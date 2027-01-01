import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { beautyArticles } from "../../src/content/beauty-articles";
import { calculations } from "../../src/content/calculations";
import type { Locale } from "./copy";
import type { Role } from "./nav";
import { palette } from "./theme";

export type HomeAction =
  | { kind: "calc"; key: string }
  | { kind: "bank"; bank: string }
  | { kind: "ai" }
  | { kind: "supplements" }
  | { kind: "article"; slug: string }
  | { kind: "subscribe" };

const actions: { id: string; mark: string; fa: string; en: string; go: HomeAction }[] = [
  { id: "calc", mark: "Ca", fa: "ماشین‌حساب‌ها", en: "Calculators", go: { kind: "calc", key: "osm" } },
  { id: "db", mark: "Db", fa: "بانک‌های دارو", en: "Drug databases", go: { kind: "bank", bank: "materials" } },
  { id: "ai", mark: "AI", fa: "هوش مصنوعی فارماوالت", en: "PharmaVault AI", go: { kind: "ai" } },
  { id: "sup", mark: "Sx", fa: "تداخل مکمل و دارو", en: "Supplement–drug", go: { kind: "supplements" } },
  { id: "bd", mark: "BD", fa: "آمارنامه", en: "Amarnameh", go: { kind: "bank", bank: "amarnameh" } },
  { id: "mag", mark: "Mg", fa: "مجله فارماوالت بیوتی", en: "PharmaVault Beauty", go: { kind: "article", slug: "melasma-tranexamic-acid" } },
];

const roleLead: Record<Role, { fa: string; en: string }> = {
  pharmacy: { fa: "ابزارهای پیشخوان داروخانه در دسترس شماست.", en: "Counter tools for the pharmacy are ready." },
  industry: { fa: "محاسبه‌ها و بانک‌های توسعه فرآورده در دسترس شماست.", en: "Development calculators and databases are ready." },
  academia: { fa: "هندبوک، آموزش و محاسبه‌های آموزشی در دسترس شماست.", en: "Handbooks, education and teaching calculators are ready." },
  enthusiast: { fa: "جستجو، مجله و ابزارهای پایه در دسترس شماست.", en: "Search, the magazine and starter tools are ready." },
};

const images: Record<number, number> = {
  1: require("../assets/beauty/1.webp"),
  2: require("../assets/beauty/2.webp"),
  3: require("../assets/beauty/3.webp"),
};

export function HomeScreen({
  locale, dark, name, role, subscribed, onGo,
}: {
  locale: Locale;
  dark: boolean;
  name: string;
  role: Role;
  subscribed: boolean;
  onGo: (action: HomeAction) => void;
}) {
  const c = palette(dark);
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    void AsyncStorage.getItem("pv_recent").then((raw) => {
      if (raw) setRecent(JSON.parse(raw) as string[]);
    });
  }, []);

  const ordered = useMemo(() => {
    const prefer = role === "pharmacy" ? ["sup", "db", "ai", "calc", "bd", "mag"]
      : role === "industry" ? ["calc", "db", "ai", "bd", "sup", "mag"]
      : role === "academia" ? ["calc", "ai", "db", "mag", "sup", "bd"]
      : ["mag", "calc", "ai", "db", "sup", "bd"];
    return prefer.map((id) => actions.find((item) => item.id === id)!);
  }, [role]);

  const hits = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (query.length < 2) return [];
    const calcs = calculations
      .filter((calc) => calc.label.fa.includes(q.trim()) || calc.label.en.toLowerCase().includes(query) || calc.key.includes(query))
      .slice(0, 4)
      .map((calc) => ({ id: calc.key, title: calc.label[locale], go: { kind: "calc", key: calc.key } as HomeAction }));
    const banks = [
      { id: "materials", fa: "بانک مواد مؤثره", en: "API database" },
      { id: "excipients", fa: "بانک Excipient", en: "Excipient database" },
      { id: "amarnameh", fa: "آمارنامه", en: "Amarnameh" },
    ].filter((bank) => bank.fa.includes(q.trim()) || bank.en.toLowerCase().includes(query))
      .map((bank) => ({ id: bank.id, title: locale === "fa" ? bank.fa : bank.en, go: { kind: "bank", bank: bank.id } as HomeAction }));
    const articles = beautyArticles
      .filter((article) => article.title.includes(q.trim()) || article.slug.includes(query))
      .slice(0, 3)
      .map((article) => ({ id: article.slug, title: article.title, go: { kind: "article", slug: article.slug } as HomeAction }));
    return [...calcs, ...banks, ...articles].slice(0, 6);
  }, [q, locale]);

  const remember = (label: string, go: HomeAction) => {
    const next = [label, ...recent.filter((item) => item !== label)].slice(0, 4);
    setRecent(next);
    void AsyncStorage.setItem("pv_recent", JSON.stringify(next));
    onGo(go);
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.paper }]}>
      <View style={styles.headerRow}>
        <Image source={require("../assets/icon.png")} style={styles.logo} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.hello, { color: c.ink }]}>{locale === "fa" ? `سلام، ${name}` : `Hello, ${name}`}</Text>
          <Text style={[styles.role, { color: c.muted }]}>{roleLead[role][locale]}</Text>
        </View>
        <Pressable onPress={() => onGo({ kind: "subscribe" })} style={[styles.chip, { backgroundColor: subscribed ? c.molecule50 : c.capsuleSoft, borderColor: c.line }]}>
          <Text style={[styles.chipText, { color: subscribed ? c.molecule700 : c.capsule700 }]}>
            {subscribed ? (locale === "fa" ? "اشتراک فعال" : "Subscribed") : (locale === "fa" ? "بدون اشتراک" : "No subscription")}
          </Text>
        </Pressable>
      </View>

      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={locale === "fa" ? "جستجو در محاسبه‌ها، بانک‌ها و مقاله‌ها" : "Search calculators, databases and articles"}
        placeholderTextColor={c.muted}
        style={[styles.search, { backgroundColor: c.card, borderColor: c.line, color: c.ink }]}
      />
      {hits.map((hit) => (
        <Pressable key={hit.id} onPress={() => remember(hit.title, hit.go)} style={[styles.hit, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text style={[styles.hitText, { color: c.ink }]}>{hit.title}</Text>
        </Pressable>
      ))}

      <Text style={[styles.section, { color: c.ink }]}>{locale === "fa" ? "دسترسی سریع" : "Quick actions"}</Text>
      <View style={styles.grid}>
        {ordered.map((item) => (
          <Pressable key={item.id} onPress={() => remember(locale === "fa" ? item.fa : item.en, item.go)} style={[styles.tile, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={[styles.mark, { backgroundColor: c.molecule50 }]}>
              <Text style={[styles.markText, { color: c.molecule700 }]}>{item.mark}</Text>
            </View>
            <Text style={[styles.tileText, { color: c.ink }]}>{locale === "fa" ? item.fa : item.en}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.section, { color: c.ink }]}>{locale === "fa" ? "ادامه از آخرین ابزار" : "Continue where you left off"}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
        {(recent.length ? recent : [locale === "fa" ? "اسمولاریته" : "Osmolarity", locale === "fa" ? "بانک مواد مؤثره" : "API database"]).map((label) => (
          <Pressable
            key={label}
            onPress={() => onGo(label.includes("اسمول") || label.includes("Osmolar") ? { kind: "calc", key: "osm" } : { kind: "bank", bank: "materials" })}
            style={[styles.recent, { backgroundColor: c.card, borderColor: c.line }]}
          >
            <Text style={[styles.recentText, { color: c.ink }]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={[styles.section, { color: c.ink }]}>{locale === "fa" ? "تازه‌های مجله" : "Latest from the magazine"}</Text>
      {beautyArticles.slice(0, 3).map((article) => (
        <Pressable key={article.slug} onPress={() => onGo({ kind: "article", slug: article.slug })} style={[styles.news, { backgroundColor: c.card, borderColor: c.line }]}>
          <Image source={images[article.image] ?? images[3]} style={styles.thumb} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.newsMeta, { color: c.capsule700 }]}>{article.category} · {article.dateFa}</Text>
            <Text style={[styles.newsTitle, { color: c.ink }]}>{article.title}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 32 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  logo: { width: 44, height: 44, borderRadius: 12 },
  hello: { fontSize: 22, fontWeight: "700", fontFamily: "Estedad" },
  role: { marginTop: 4, fontSize: 13, lineHeight: 20, fontFamily: "Estedad" },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 8, minHeight: 36, justifyContent: "center" },
  chipText: { fontSize: 12, fontWeight: "700", fontFamily: "Estedad" },
  search: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontFamily: "Estedad", marginBottom: 8 },
  hit: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8, minHeight: 44 },
  hitText: { fontFamily: "Estedad", fontWeight: "600" },
  section: { fontSize: 16, fontWeight: "700", marginTop: 16, marginBottom: 8, fontFamily: "Estedad" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48%", borderWidth: 1, borderRadius: 16, padding: 12, minHeight: 96, shadowColor: "#0B1F3A", shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  mark: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  markText: { fontWeight: "700", fontSize: 12 },
  tileText: { fontFamily: "Estedad", fontWeight: "700", lineHeight: 22 },
  recentRow: { gap: 8, paddingBottom: 4 },
  recent: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: "center" },
  recentText: { fontFamily: "Estedad", fontWeight: "600" },
  news: { flexDirection: "row", gap: 12, borderWidth: 1, borderRadius: 16, padding: 10, marginBottom: 8, minHeight: 88 },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: "#12305A" },
  newsMeta: { fontSize: 12, fontFamily: "Estedad", marginBottom: 4 },
  newsTitle: { fontFamily: "Estedad", fontWeight: "700", lineHeight: 22 },
});
