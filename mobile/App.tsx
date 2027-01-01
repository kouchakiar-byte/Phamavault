import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Audio } from "expo-av";
import * as DocumentPicker from "expo-document-picker";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, I18nManager, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { calculations, calculationGroups, calculationRefs } from "../src/content/calculations";
import { beautyArticles } from "../src/content/beauty-articles";
import { beautyStories } from "../src/content/beauty";
import { calcDefaults, calcExamples } from "../src/lib/calc/defaults";
import { friabilityEdits, friabilityNote } from "../src/lib/calc/friability";
import { runCalculator, type SaltLookup } from "../src/lib/calc/engine";
import { calcFields } from "../src/lib/calc/fields";
import { api } from "./src/api";
import { t, type Locale } from "./src/copy";
import { navGroups, type Role } from "./src/nav";
import { DrugInteractions, SupplementInteractions } from "./src/pharmacy";
import { DatabaseHome, DatabaseScreen, MagazineArticle, SubscriptionScreen } from "./src/phase2";
import { syncContent, type ContentBundle } from "./src/content-sync";
import { SessionProvider, useSession } from "./src/session";
import { HomeScreen, type HomeAction } from "./src/home";
import { API_URL, colors, palette } from "./src/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image, useColorScheme } from "react-native";

type Tab = "home" | "ai" | "tools" | "banks" | "news" | "profile";
type Screen =
  | { name: "tabs" }
  | { name: "sections" }
  | { name: "calc"; key: string }
  | { name: "auth"; mode: "login" | "register" | "forgot" }
  | { name: "article"; slug: string }
  | { name: "interactions" }
  | { name: "supplements" }
  | { name: "database"; bank: string }
  | { name: "subscribe" }
  | { name: "history" };

const preview = (() => {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search);
})();

export default function App() {
  const [fontsLoaded] = useFonts({
    Estedad: require("./assets/fonts/Estedad-Regular.woff2"),
    EstedadBold: require("./assets/fonts/Estedad-Bold.woff2"),
    Plex: require("./assets/fonts/ibm-plex-sans-latin-400-normal.woff2"),
    PlexBold: require("./assets/fonts/ibm-plex-sans-latin-700-normal.woff2"),
  });
  if (!fontsLoaded) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.molecule500} />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <Root />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const session = useSession();
  const locale = (preview?.get("lang") === "en" ? "en" : preview ? "fa" : session.locale) as Locale;
  const rtl = locale === "fa";
  useEffect(() => {
    if (Platform.OS !== "web") I18nManager.allowRTL(true);
    void syncContent();
  }, []);

  const previewScreen = preview?.get("screen");
  if (previewScreen === "splash" || previewScreen === "icon") {
    return (
      <View style={{ flex: 1, backgroundColor: "#0B1F3A", alignItems: "center", justifyContent: "center" }}>
        <Image source={previewScreen === "icon" ? require("./assets/icon.png") : require("./assets/splash-icon.png")} style={{ width: previewScreen === "icon" ? 220 : 180, height: previewScreen === "icon" ? 220 : 180, borderRadius: previewScreen === "icon" ? 48 : 0 }} />
        {previewScreen === "splash" && <Text style={{ color: "#FFFFFF", marginTop: 16, fontSize: 22, fontWeight: "700" }}>PharmaVault</Text>}
      </View>
    );
  }

  if (!session.ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.molecule500} />
      </View>
    );
  }

  const forceOnboarding = previewScreen === "onboarding" || previewScreen === "role";
  const skipOnboarding = Boolean(previewScreen && previewScreen !== "onboarding" && previewScreen !== "role");
  if ((!session.onboarded && !skipOnboarding) || forceOnboarding) {
    return <Onboarding locale={locale} rtl={rtl} startAtRole={previewScreen === "role" || previewScreen === "onboarding"} />;
  }
  return <Shell locale={locale} rtl={rtl} />;
}

function Onboarding({ locale, rtl, startAtRole }: { locale: Locale; rtl: boolean; startAtRole: boolean }) {
  const session = useSession();
  const [step, setStep] = useState<"welcome" | "role" | "auth">(startAtRole ? "role" : "welcome");
  const roles: { id: Role; label: string }[] = [
    { id: "pharmacy", label: t("pharmacyRole", locale) },
    { id: "industry", label: t("industryRole", locale) },
    { id: "academia", label: t("academiaRole", locale) },
    { id: "enthusiast", label: t("enthusiastRole", locale) },
  ];
  return (
    <SafeAreaView style={[styles.screen, rtl && styles.rtl]}>
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Text style={styles.brand}>PharmaVault</Text>
        <Text style={styles.heroLead}>{t("tagline", locale)}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.pad}>
        {step === "welcome" && (
          <>
            <Text style={styles.h1}>{locale === "fa" ? "به اپ فارماوالت خوش آمدید" : "Welcome to the PharmaVault app"}</Text>
            <Text style={styles.lead}>
              {locale === "fa"
                ? "ابزارها، بانک‌های داده، هوش مصنوعی فارماوالت و اخبار دارو و آرایشی، با همان حساب سایت."
                : "Tools, databases, PharmaVault AI and pharma plus cosmetics news, with the same site account."}
            </Text>
            <Primary label={t("continue", locale)} onPress={() => setStep("role")} />
            <Ghost label={locale === "fa" ? "English" : "فارسی"} onPress={() => session.setLocale(locale === "fa" ? "en" : "fa")} />
          </>
        )}
        {step === "role" && (
          <>
            <Text style={styles.h1}>{t("roleTitle", locale)}</Text>
            <Text style={styles.lead}>{t("roleLead", locale)}</Text>
            {roles.map((role) => (
              <Pressable
                key={role.id}
                onPress={() => session.setRole(role.id)}
                style={[styles.role, session.role === role.id && styles.roleOn]}
              >
                <Text style={[styles.roleText, session.role === role.id && styles.roleTextOn]}>{role.label}</Text>
              </Pressable>
            ))}
            <Primary
              label={t("continue", locale)}
              onPress={() => {
                if (!session.role) session.setRole("enthusiast");
                setStep("auth");
              }}
            />
          </>
        )}
        {step === "auth" && (
          <AuthForm
            locale={locale}
            mode="login"
            onDone={() => session.finishOnboarding()}
            onGuest={() => session.finishOnboarding()}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Shell({ locale, rtl }: { locale: Locale; rtl: boolean }) {
  const previewScreen = preview?.get("screen");
  const previewRole = preview?.get("role") as Role | null;
  const session = useSession();
  const scheme = useColorScheme();
  const dark = preview?.get("theme") === "dark" || (preview?.get("theme") !== "light" && scheme === "dark");
  const tone = palette(dark);
  useEffect(() => {
    if (previewRole) session.setRole(previewRole);
    if (preview?.get("lang") === "en" || preview?.get("lang") === "fa") session.setLocale(preview.get("lang") as Locale);
  }, []);
  const initialTab: Tab =
    previewScreen === "ai" ? "ai" : previewScreen === "tools" || previewScreen === "calc" ? "tools" : previewScreen === "news" ? "news" : previewScreen === "banks" || previewScreen === "sections" ? "banks" : previewScreen === "profile" ? "profile" : "home";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [remote, setRemote] = useState<ContentBundle | null>(null);
  useEffect(() => {
    void syncContent().then(setRemote);
  }, []);
  const [screen, setScreen] = useState<Screen>(
    previewScreen === "sections" ? { name: "sections" } : previewScreen === "calc" ? { name: "calc", key: preview?.get("key") || "osm" } : previewScreen === "interactions" ? { name: "interactions" } : previewScreen === "supplements" ? { name: "supplements" } : previewScreen === "database" ? { name: "database", bank: preview?.get("bank") || "materials" } : previewScreen === "subscribe" ? { name: "subscribe" } : previewScreen === "history" || previewScreen === "article" ? { name: previewScreen === "article" ? "article" : "history", slug: preview?.get("slug") || "melasma-tranexamic-acid" } as Screen : { name: "tabs" },
  );

  const tabs: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: "home", label: t("home", locale), icon: "home-outline" },
    { id: "ai", label: "AI", icon: "sparkles-outline" },
    { id: "tools", label: t("tools", locale), icon: "calculator-outline" },
    { id: "banks", label: t("banks", locale), icon: "flask-outline" },
    { id: "news", label: locale === "fa" ? "مجله" : "News", icon: "newspaper-outline" },
    { id: "profile", label: t("profile", locale), icon: "person-outline" },
  ];

  return (
    <SafeAreaView style={[styles.screen, rtl && styles.rtl, { backgroundColor: tone.paper }]} edges={["top"]}>
      <StatusBar style="light" />
      <View style={[styles.topbar, { backgroundColor: tone.bar }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Image source={require("./assets/icon.png")} style={{ width: 28, height: 28, borderRadius: 8 }} />
          <Text style={styles.topBrand}>PharmaVault</Text>
        </View>
        <Pressable onPress={() => setScreen({ name: "sections" })}>
          <Text style={styles.link}>{t("sections", locale)}</Text>
        </Pressable>
      </View>
      <View style={{ flex: 1 }}>
        {screen.name === "sections" && <Sections locale={locale} onBack={() => setScreen({ name: "tabs" })} onCalc={(key) => setScreen({ name: "calc", key })} />}
        {screen.name === "calc" && <CalcScreen key={screen.key} locale={locale} calcKey={screen.key} onBack={() => setScreen({ name: "tabs" })} />}
        {screen.name === "auth" && (
          <ScrollView contentContainerStyle={styles.pad}>
            <AuthForm locale={locale} mode={screen.mode} onDone={() => setScreen({ name: "tabs" })} />
          </ScrollView>
        )}
        {screen.name === "article" && <MagazineArticle locale={locale} slug={screen.slug} />}
        {screen.name === "database" && <DatabaseScreen locale={locale} bank={screen.bank} initialQuery={preview?.get("q") || ""} token={session.token} />}
        {screen.name === "subscribe" && <SubscriptionScreen locale={locale} token={session.token} />}
        {screen.name === "history" && <AiHistory locale={locale} />}
        {screen.name === "interactions" && <DrugInteractions locale={locale} initial={preview?.get("q") || ""} />}
        {screen.name === "supplements" && <SupplementInteractions locale={locale} initial={preview?.get("q") || ""} />}
        {screen.name === "tabs" && tab === "home" && (
          <HomeScreen
            locale={locale}
            dark={dark}
            name={session.user?.name || (locale === "fa" ? "مهمان عزیز" : "dear guest")}
            role={(previewRole || session.role || "enthusiast") as Role}
            subscribed={session.user?.subscription.status === "active"}
            onGo={(action: HomeAction) => {
              if (action.kind === "calc") setScreen({ name: "calc", key: action.key });
              else if (action.kind === "bank") setScreen({ name: "database", bank: action.bank });
              else if (action.kind === "ai") setTab("ai");
              else if (action.kind === "supplements") setScreen({ name: "supplements" });
              else if (action.kind === "article") setScreen({ name: "article", slug: action.slug });
              else setScreen({ name: "subscribe" });
            }}
          />
        )}
        {screen.name === "tabs" && tab === "ai" && <AiChat locale={locale} onHistory={() => setScreen({ name: "history" })} />}
        {screen.name === "tabs" && tab === "tools" && <ToolsList locale={locale} onCalc={(key) => setScreen({ name: "calc", key })} />}
        {screen.name === "tabs" && tab === "banks" && <DatabaseHome locale={locale} onOpen={(bank) => setScreen({ name: "database", bank })} />}
        {screen.name === "tabs" && tab === "news" && <News locale={locale} remote={remote} onArticle={(slug) => setScreen({ name: "article", slug })} />}
        {screen.name === "tabs" && tab === "profile" && <Profile locale={locale} onAuth={(mode) => setScreen({ name: "auth", mode })} onSubscribe={() => setScreen({ name: "subscribe" })} />}
      </View>
      {screen.name === "tabs" && (
        <View style={[styles.tabs, { backgroundColor: tone.card, borderTopColor: tone.line }]}>
          {tabs.map((item) => (
            <Pressable key={item.id} onPress={() => setTab(item.id)} style={styles.tab}>
              <View style={[styles.tabIcon, tab === item.id && { backgroundColor: dark ? "#0A3D3B" : "#EDFAF9" }]}>
                <Ionicons name={item.icon} size={18} color={tab === item.id ? "#0A7A76" : tone.muted} />
              </View>
              <Text style={[styles.tabText, { color: tone.muted }, tab === item.id && styles.tabOn]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

function ToolsList({ locale, onCalc }: { locale: Locale; onCalc: (key: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{t("tools", locale)}</Text>
      <Text style={styles.muted}>{t("offline", locale)}</Text>
      {calculationGroups.map((group) => (
        <View key={group.key} style={{ marginTop: 16 }}>
          <Text style={styles.h2}>{group.title[locale]}</Text>
          {calculations.filter((calc) => calc.group === group.key).map((calc) => (
            <Pressable key={calc.key} style={styles.card} onPress={() => onCalc(calc.key)}>
              <Text style={styles.cardTitle}>{calc.label[locale]}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function CalcScreen({ locale, calcKey, onBack }: { locale: Locale; calcKey: string; onBack: () => void }) {
  const calc = calculations.find((item) => item.key === calcKey) ?? calculations[0];
  const [values, setValues] = useState(() => ({ ...calcDefaults }));
  const [showExample, setShowExample] = useState(false);
  const [salts, setSalts] = useState<SaltLookup[] | undefined>();
  useEffect(() => {
    if (calc.key !== "salt") return;
    import("../src/data/salt-forms.json").then((mod) => {
      const rows = (mod.default as { rows: SaltLookup[] }).rows;
      setSalts(rows);
    }).catch(() => undefined);
  }, [calc.key]);
  const example = calcExamples[calc.key];
  // Read-only display data is separate from editable actual test state, including web preview.
  const locked = showExample && !!example;
  const displayed = locked ? example! : values;
  const output = useMemo(() => runCalculator(calc.key, displayed, locale, { salts }), [calc.key, displayed, locale, salts]);
  const fields = calcFields[calc.key] ?? [];
  const editValue = (id: string, value: string) => {
    if (locked) return;
    setValues(prev => ({ ...prev, ...(calc.key === "fri" ? friabilityEdits(id, value, prev[id]) : { [id]: value }) }));
  };
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Ghost label={locale === "fa" ? "بازگشت" : "Back"} onPress={onBack} />
      <Text style={styles.h1}>{calc.title[locale]}</Text>
      {example && (
        <View style={{ gap: 8 }}>
          <Text style={styles.h2}>{locked ? (locale === "fa" ? "نمونه آموزشی قفل‌شده" : "Locked educational example") : (locale === "fa" ? "داده واقعی آزمون" : "Actual test data")}</Text>
          <Text style={styles.warn}>{locked
            ? (locale === "fa" ? "اعداد فرضی و فقط برای آموزش‌اند؛ قابل ویرایش یا انتقال به فرم واقعی نیستند." : "Illustrative values only; they cannot be edited or copied into actual test fields by the app.")
            : (locale === "fa" ? "همه اندازه‌گیری‌ها و مشاهدات مستند را وارد کنید. این ابزار مجوز آزادسازی بچ نیست." : "Enter actual documented measurements and observations. This is not a batch release decision.")}</Text>
          <Ghost label={locked ? (locale === "fa" ? "بازگشت به داده واقعی" : "Return to actual data") : (locale === "fa" ? "نمایش نمونه آموزشی قفل‌شده" : "View locked educational example")} onPress={() => setShowExample(!locked)} />
        </View>
      )}
      <Text style={styles.h2}>{t("inputs", locale)}</Text>
      {fields.map((field) => (
        <View key={field.id} style={styles.field}>
          <Text style={styles.label}>{field.label[locale]}</Text>
          {locked ? (
            <Text style={styles.input}>{field.kind === "choice" ? field.options?.find(option => option.value === displayed[field.id])?.label[locale] ?? "–" : displayed[field.id] || "–"}</Text>
          ) : field.kind === "choice" ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {(field.options ?? []).map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => editValue(field.id, option.value)}
                  style={[styles.chip, values[field.id] === option.value && styles.chipOn]}
                >
                  <Text style={[styles.chipText, values[field.id] === option.value && styles.chipTextOn]}>{option.label[locale]}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <TextInput
              value={values[field.id] ?? ""}
              onChangeText={(text) => editValue(field.id, text)}
              style={styles.input}
              multiline={field.kind === "list"}
              textAlign={locale === "fa" ? "right" : "left"}
            />
          )}
        </View>
      ))}
      <Text style={styles.h2}>{t("results", locale)}</Text>
      <View style={styles.resultBox}>
        {output.results.filter((row) => !row.hidden).map((row) => (
          <View key={row.label.en} style={styles.resultRow}>
            <Text style={styles.resultLabel}>{row.label[locale]}</Text>
            <Text style={styles.resultValue}>{row.value}</Text>
          </View>
        ))}
        {!!output.message && <Text style={styles.warn}>{output.message}</Text>}
      </View>
      <Text style={styles.h2}>{t("formula", locale)}</Text>
      <Text style={styles.equation}>{calc.equation}</Text>
      {calc.key === "fri" && <Text style={styles.muted}>{friabilityNote[locale]}</Text>}
      {calc.key === "lal" && <Text style={styles.muted}>{locale === "fa"
        ? "استانداردها، رقت، تکرارها، زمان واکنش نمونه و PPC، بازیافت اسپایک و کنترل منفی مستند را مطابق روش و مشخصات مصوب آزمایشگاه بررسی کنید. داده خلاصه جایگزین اعتبارسنجی روش یا تصمیم آزادسازی نیست."
        : "Review documented standards, dilution, replicates, sample and PPC reaction times, spike recovery and negative control under the approved method and specification. Summary data are not method validation or a batch release decision."}</Text>}
      {(calculationRefs[calc.key] ?? []).map((ref) => (
        <Text key={ref} style={styles.muted}>{ref}</Text>
      ))}
    </ScrollView>
  );
}

function Sections({ locale, onBack, onCalc }: { locale: Locale; onBack: () => void; onCalc: (key: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Ghost label={locale === "fa" ? "بازگشت" : "Back"} onPress={onBack} />
      <Text style={styles.h1}>{t("sections", locale)}</Text>
      {navGroups.map((group) => (
        <View key={group.key} style={{ marginBottom: 16 }}>
          <Text style={styles.h2}>{locale === "fa" ? group.fa : group.en}</Text>
          {group.items.map((item) => (
            <Pressable
              key={item.key}
              style={styles.card}
              onPress={() => {
                if (item.href === "tools") onCalc("pot");
                else if (item.href === "ai") onBack();
                else void Linking.openURL(`${API_URL}/${locale}/${item.href.replace(/^\//, "").replace(/^#/, "")}`);
              }}
            >
              <Text style={styles.cardTitle}>{locale === "fa" ? item.fa : item.en}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function Banks({ locale, onSections }: { locale: Locale; onSections: () => void }) {
  const items = navGroups.flatMap((group) => group.items).filter((item) =>
    ["suppliers", "materials", "excipients", "references", "qc", "pharmacy-interactions"].includes(item.key),
  );
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{t("banks", locale)}</Text>
      <Text style={styles.lead}>{t("banksLead", locale)}</Text>
      {items.map((item) => (
        <Pressable key={item.key} style={styles.card} onPress={() => void Linking.openURL(`${API_URL}/${locale}/${item.href}`)}>
          <Text style={styles.cardTitle}>{locale === "fa" ? item.fa : item.en}</Text>
        </Pressable>
      ))}
      <Ghost label={t("sections", locale)} onPress={onSections} />
    </ScrollView>
  );
}

function News({ locale, remote, onArticle }: { locale: Locale; remote: ContentBundle | null; onArticle: (slug: string) => void }) {
  const articles = remote?.news.articles?.length
    ? remote.news.articles.map((article) => ({ slug: article.slug, title: article.title, dateFa: article.dateFa }))
    : beautyArticles.map((article) => ({ slug: article.slug, title: article.title, dateFa: article.dateFa }));
  const stories = remote?.news.stories?.length ? remote.news.stories : beautyStories;
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{t("news", locale)}</Text>
      <Text style={styles.lead}>{t("newsLead", locale)}</Text>
      {articles.map((article) => (
        <Pressable key={article.slug} style={styles.card} onPress={() => onArticle(article.slug)}>
          <Text style={styles.cardTitle}>{article.title}</Text>
          <Text style={styles.muted}>{article.dateFa}</Text>
        </Pressable>
      ))}
      {stories.map((story) => (
        <View key={story.id} style={styles.card}>
          <Text style={styles.cardTitle}>{story.title}</Text>
          <Text style={styles.muted}>{story.intro}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

function Article({ slug, onBack }: { locale: Locale; slug: string; onBack: () => void }) {
  const article = beautyArticles.find((item) => item.slug === slug);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Ghost label="بازگشت" onPress={onBack} />
      <Text style={styles.h1}>{article?.title}</Text>
      <Text style={styles.lead}>{article?.intro}</Text>
    </ScrollView>
  );
}

function AiChat({ locale, onHistory }: { locale: Locale; onHistory: () => void }) {
  const session = useSession();
  const [text, setText] = useState(preview?.get("screen") === "ai" ? (locale === "fa" ? "پایداری قرص را چگونه بررسی کنیم؟" : "How should tablet stability be checked?") : "");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>(
    preview?.get("screen") === "ai"
      ? [
          { role: "user", content: locale === "fa" ? "پایداری قرص را چگونه بررسی کنیم؟" : "How should tablet stability be checked?" },
          { role: "assistant", content: locale === "fa" ? "برای آموزش، شرایط ICH Q1A و برنامه زمان‌بندی آزمون را با مشخصات فرآورده تطبیق دهید. این پاسخ نمونه پیش‌نمایش است." : "For training, match ICH Q1A conditions and the testing schedule to the product specification. This is a preview sample." },
        ]
      : [],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [attachment, setAttachment] = useState<{ name: string; mime: string; data: string } | null>(null);

  const send = async () => {
    const question = text.trim();
    if (!question) return;
    const next = [...messages, { role: "user" as const, content: question }];
    setMessages(next);
    setText("");
    setBusy(true);
    setError("");
    try {
      const result = await api.chat(session.token, locale, next, attachment ? [attachment] : undefined);
      const answered = [...next, { role: "assistant" as const, content: result.answer }];
      setMessages(answered);
      setAttachment(null);
      if (session.token) void api.saveConversation(session.token, question.slice(0, 80), answered).catch(() => undefined);
      else void AsyncStorage.setItem("pv_ai_history", JSON.stringify(answered));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error", locale));
    } finally {
      setBusy(false);
    }
  };

  const pickAttachment = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const data = await blobToBase64(blob);
      setAttachment({ name: asset.name, mime: asset.mimeType || "application/pdf", data });
    } catch {
      setError(locale === "fa" ? "انتخاب فایل در این پیش‌نمایش انجام نشد." : "The file could not be attached in this preview.");
    }
  };

  const toggleVoice = async () => {
    try {
      if (recording) {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(null);
        if (!uri) return;
        const response = await fetch(uri);
        const blob = await response.blob();
        const audio = await blobToBase64(blob);
        const result = await api.transcribe(session.token, locale, audio);
        setText(result.text);
        return;
      }
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        setError(locale === "fa" ? "دسترسی میکروفون داده نشد." : "Microphone permission was not granted.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const next = new Audio.Recording();
      await next.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await next.startAsync();
      setRecording(next);
    } catch {
      setError(locale === "fa" ? "ضبط صدا در این پیش‌نمایش در دسترس نیست." : "Voice recording is not available in this preview.");
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.h1}>{t("aiName", locale)}</Text>
        <Text style={styles.lead}>{t("aiLead", locale)}</Text>
        <Ghost label={locale === "fa" ? "تاریخچه گفتگو" : "Conversation history"} onPress={onHistory} />
        {messages.map((message, index) => (
          <View key={index} style={[styles.bubble, message.role === "user" ? styles.userBubble : styles.aiBubble]}>
            <Text style={message.role === "user" ? styles.userText : styles.aiText}>{message.content}</Text>
          </View>
        ))}
        {!!error && <Text style={styles.warn}>{error}</Text>}
      </ScrollView>
      <View style={styles.composer}>
        <TextInput value={text} onChangeText={setText} placeholder={t("ask", locale)} style={[styles.input, { flex: 1 }]} textAlign={locale === "fa" ? "right" : "left"} />
        <Pressable onPress={() => void pickAttachment()} style={styles.smallBtn}>
          <Text style={styles.smallBtnText}>{attachment ? "1" : locale === "fa" ? "پیوست" : "Attach"}</Text>
        </Pressable>
        <Pressable onPress={() => void toggleVoice()} style={styles.smallBtn}>
          <Text style={styles.smallBtnText}>{recording ? t("voiceStop", locale) : t("voice", locale)}</Text>
        </Pressable>
        <Pressable onPress={() => void send()} style={styles.smallBtn} disabled={busy}>
          <Text style={styles.smallBtnText}>{busy ? "…" : t("send", locale)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Profile({ locale, onAuth, onSubscribe }: { locale: Locale; onAuth: (mode: "login" | "register" | "forgot") => void; onSubscribe: () => void }) {
  const session = useSession();
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{t("profile", locale)}</Text>
      {session.user ? (
        <>
          <Text style={styles.lead}>{session.user.name}</Text>
          <Text style={styles.muted}>{session.user.email ?? session.user.mobile}</Text>
          <Text style={styles.h2}>{t("subscription", locale)}</Text>
          <Text style={styles.lead}>
            {session.user.subscription.status === "active"
              ? `${session.user.subscription.plan} · ${session.user.subscription.endsAt ?? ""}`
              : t("noPlan", locale)}
          </Text>
          <Primary label={t("signOut", locale)} onPress={() => void session.signOut()} />
          <Ghost label={locale === "fa" ? "خرید یا تمدید اشتراک" : "Buy or renew"} onPress={onSubscribe} />
        </>
      ) : (
        <>
          <Text style={styles.lead}>{t("guest", locale)}</Text>
          <Primary label={t("signIn", locale)} onPress={() => onAuth("login")} />
          <Ghost label={t("signUp", locale)} onPress={() => onAuth("register")} />
          <Ghost label={t("forgot", locale)} onPress={() => onAuth("forgot")} />
        </>
      )}
      <Text style={styles.h2}>{t("language", locale)}</Text>
      <Ghost label={locale === "fa" ? "English" : "فارسی"} onPress={() => session.setLocale(locale === "fa" ? "en" : "fa")} />
      <Ghost label={locale === "fa" ? "خرید یا تمدید اشتراک" : "Buy or renew"} onPress={onSubscribe} />
      <PushOptIn locale={locale} />
    </ScrollView>
  );
}

function PushOptIn({ locale }: { locale: Locale }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem("pv_push").then((value) => setOn(value === "1"));
  }, []);
  return (
    <Ghost
      label={on ? (locale === "fa" ? "اعلان خبر روشن است" : "News alerts are on") : (locale === "fa" ? "روشن کردن اعلان خبر" : "Turn on news alerts")}
      onPress={() => {
        const next = !on;
        setOn(next);
        void AsyncStorage.setItem("pv_push", next ? "1" : "0");
      }}
    />
  );
}

function AiHistory({ locale }: { locale: Locale }) {
  const session = useSession();
  const [rows, setRows] = useState<{ id: string; title: string }[]>(
    preview?.get("screen") === "history"
      ? [{ id: "preview", title: locale === "fa" ? "پایداری قرص و ICH Q1A" : "Tablet stability and ICH Q1A" }]
      : [],
  );
  useEffect(() => {
    if (!session.token) return;
    void fetch(`${API_URL}/api/ai/conversations`, { headers: { Authorization: `Bearer ${session.token}` } })
      .then((response) => response.json())
      .then((data: { conversations?: { id: string; title: string }[] }) => {
        if (data.conversations?.length) setRows(data.conversations);
      })
      .catch(() => undefined);
  }, [session.token]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{locale === "fa" ? "تاریخچه گفتگو" : "Conversation history"}</Text>
      <Text style={styles.lead}>{locale === "fa" ? "گفتگوهای حساب روی سایت ذخیره می‌شوند. بدون ورود، تاریخچه روی دستگاه می‌ماند." : "Signed-in conversations are stored with the site account. Guests keep history on the device."}</Text>
      {rows.map((row) => (
        <View key={row.id} style={styles.card}>
          <Text style={styles.cardTitle}>{row.title}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

function AuthForm({
  locale, mode, onDone, onGuest,
}: { locale: Locale; mode: "login" | "register" | "forgot"; onDone: () => void; onGuest?: () => void }) {
  const session = useSession();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [org, setOrg] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const kind = session.role === "pharmacy" ? "pharmacy" : session.role === "industry" ? "company" : "individual";

  const submit = async () => {
    setError("");
    setOk("");
    try {
      if (mode === "login") {
        const result = await api.login(identifier, password);
        await session.signIn(result.token, result.user);
        onDone();
      } else if (mode === "forgot") {
        await api.forgot(email, locale);
        setOk(t("resetSent", locale));
      } else {
        const result = await api.register({
          name, email, mobile, password, passwordRepeat, emailCode: code, kind, org, locale,
        });
        await session.signIn(result.token, result.user);
        onDone();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error", locale));
    }
  };

  return (
    <View>
      <Text style={styles.h1}>{mode === "login" ? t("signIn", locale) : mode === "forgot" ? t("forgot", locale) : t("signUp", locale)}</Text>
      {mode === "login" && (
        <>
          <Field label={t("identifier", locale)} value={identifier} onChange={setIdentifier} />
          <Field label={t("password", locale)} value={password} onChange={setPassword} secure />
        </>
      )}
      {mode === "forgot" && <Field label={t("email", locale)} value={email} onChange={setEmail} />}
      {mode === "register" && (
        <>
          <Field label={t("name", locale)} value={name} onChange={setName} />
          <Field label={t("email", locale)} value={email} onChange={setEmail} />
          <Field label={t("mobile", locale)} value={mobile} onChange={setMobile} />
          {(kind === "company" || kind === "pharmacy") && <Field label={t("org", locale)} value={org} onChange={setOrg} />}
          <Field label={t("password", locale)} value={password} onChange={setPassword} secure />
          <Field label={t("passwordRepeat", locale)} value={passwordRepeat} onChange={setPasswordRepeat} secure />
          <Ghost label={t("sendCode", locale)} onPress={() => void api.registerCode(email, locale).then(() => setOk(t("sendCode", locale))).catch((err: Error) => setError(err.message))} />
          <Field label={t("emailCode", locale)} value={code} onChange={setCode} />
        </>
      )}
      {!!error && <Text style={styles.warn}>{error}</Text>}
      {!!ok && <Text style={styles.ok}>{ok}</Text>}
      <Primary label={mode === "forgot" ? t("forgot", locale) : mode === "login" ? t("signIn", locale) : t("signUp", locale)} onPress={() => void submit()} />
      {onGuest && <Ghost label={t("skip", locale)} onPress={onGuest} />}
    </View>
  );
}

function Field({ label, value, onChange, secure }: { label: string; value: string; onChange: (value: string) => void; secure?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} secureTextEntry={secure} style={styles.input} />
    </View>
  );
}

function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.primary}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

function Ghost({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.ghost}>
      <Text style={styles.ghostText}>{label}</Text>
    </Pressable>
  );
}

function roleLabel(role: Role, locale: Locale) {
  if (role === "pharmacy") return t("pharmacyRole", locale);
  if (role === "industry") return t("industryRole", locale);
  if (role === "academia") return t("academiaRole", locale);
  return t("enthusiastRole", locale);
}

async function blobToBase64(blob: Blob) {
  const buffer = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const font = Platform.OS === "web" ? "Estedad, Tahoma, sans-serif" : "Estedad";

const styles = StyleSheet.create({
  boot: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  screen: { flex: 1, backgroundColor: colors.paper },
  rtl: { direction: "rtl" },
  hero: { backgroundColor: colors.vault900, padding: 24 },
  brand: { color: colors.white, fontSize: 28, fontWeight: "700", fontFamily: font },
  heroLead: { color: colors.capsule400, marginTop: 6, fontFamily: font },
  pad: { padding: 16, paddingBottom: 32 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.vault900, marginBottom: 8, fontFamily: font },
  h2: { fontSize: 16, fontWeight: "700", color: colors.molecule500, marginTop: 12, marginBottom: 8, fontFamily: font },
  lead: { color: colors.ink, lineHeight: 24, marginBottom: 12, fontFamily: font },
  muted: { color: colors.muted, marginTop: 6, fontFamily: font },
  card: { backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 8 },
  cardTitle: { color: colors.vault900, fontWeight: "600", fontFamily: font },
  primary: { backgroundColor: colors.vault900, borderRadius: 999, padding: 14, alignItems: "center", marginTop: 12 },
  primaryText: { color: colors.white, fontWeight: "700", fontFamily: font },
  ghost: { borderColor: colors.line, borderWidth: 1, borderRadius: 999, padding: 12, alignItems: "center", marginTop: 8, backgroundColor: colors.white },
  ghostText: { color: colors.vault900, fontWeight: "600", fontFamily: font },
  role: { borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 14, marginBottom: 8, backgroundColor: colors.white },
  roleOn: { borderColor: colors.molecule500, backgroundColor: colors.molecule50 },
  roleText: { color: colors.ink, fontFamily: font },
  roleTextOn: { color: colors.vault900, fontWeight: "700" },
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.vault900 },
  topBrand: { color: colors.white, fontWeight: "700", fontSize: 18, fontFamily: font },
  link: { color: colors.capsule400, fontWeight: "700", fontFamily: font },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white, paddingBottom: 8 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 8, minHeight: 56 },
  tabIcon: { width: 28, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  tabMark: { fontSize: 12, fontWeight: "700" },
  tabText: { color: colors.muted, fontSize: 11, fontFamily: font },
  tabOn: { color: colors.molecule500, fontWeight: "700" },
  field: { marginBottom: 10 },
  label: { color: colors.muted, marginBottom: 4, fontFamily: font },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 10, color: colors.ink, fontFamily: font },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.molecule500, borderColor: colors.molecule500 },
  chipText: { color: colors.ink, fontSize: 12, fontFamily: font },
  chipTextOn: { color: colors.white },
  resultBox: { backgroundColor: colors.molecule50, borderRadius: 16, padding: 12 },
  resultRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultLabel: { color: colors.muted, flex: 1, fontFamily: font },
  resultValue: { color: colors.vault900, fontWeight: "700", fontFamily: font },
  equation: { color: colors.molecule500, fontFamily: Platform.OS === "web" ? "monospace" : undefined, marginBottom: 8 },
  warn: { color: colors.danger, marginTop: 8, fontFamily: font },
  ok: { color: colors.molecule500, marginTop: 8, fontFamily: font },
  bubble: { borderRadius: 16, padding: 12, marginBottom: 8 },
  userBubble: { backgroundColor: colors.vault900, alignSelf: "flex-end", maxWidth: "90%" },
  aiBubble: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignSelf: "flex-start", maxWidth: "90%" },
  userText: { color: colors.white, fontFamily: font },
  aiText: { color: colors.ink, fontFamily: font },
  composer: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white, alignItems: "center" },
  smallBtn: { backgroundColor: colors.vault900, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10 },
  smallBtnText: { color: colors.white, fontSize: 12, fontFamily: font },
});
