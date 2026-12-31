import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { beautyArticles } from "../../src/content/beauty-articles";
import { API_URL, colors } from "./theme";
import { startPurchase, STORE } from "./billing";
import type { Locale } from "./copy";

type Hit = { id: string; title: string; subtitle: string; meta?: string };
type Bank = { id: string; fa: string; en: string };

const banks: Bank[] = [
  { id: "materials", fa: "بانک مواد مؤثره (API)", en: "API database" },
  { id: "excipients", fa: "بانک Excipient", en: "Excipient database" },
  { id: "suppliers", fa: "بانک تأمین‌کنندگان", en: "Supplier bank" },
  { id: "formulation", fa: "مشاور فرمولاسیون و برند مرجع", en: "Formulation advisor" },
  { id: "qc", fa: "روش‌های QC و CoA", en: "QC methods and CoA" },
  { id: "qa", fa: "SOP و GMP", en: "SOP and GMP" },
  { id: "regulatory", fa: "راهنمای ICH و CTD", en: "ICH and CTD guides" },
  { id: "references", fa: "رفرنس‌ها و فارماکوپه‌ها", en: "References" },
  { id: "handbooks", fa: "هندبوک و آموزش", en: "Handbooks" },
  { id: "amarnameh", fa: "داشبورد آمارنامه", en: "Amarnameh dashboard" },
];

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  try {
    const value = await load();
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return value;
  } catch {
    const saved = await AsyncStorage.getItem(key);
    if (!saved) throw new Error("offline");
    return JSON.parse(saved) as T;
  }
}

export function DatabaseHome({ locale, onOpen }: { locale: Locale; onOpen: (bank: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.kicker}>PharmaVault</Text>
      <Text style={styles.h1}>{locale === "fa" ? "بانک‌های داده" : "Databases"}</Text>
      <Text style={styles.lead}>{locale === "fa" ? "جستجو و فیلتر هر بانک داخل اپلیکیشن انجام می‌شود." : "Search and filters stay inside the app."}</Text>
      {banks.map((bank) => (
        <Pressable key={bank.id} style={styles.card} onPress={() => onOpen(bank.id)}>
          <View style={styles.icon}><Text style={styles.iconText}>{bank.id.slice(0, 2).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{locale === "fa" ? bank.fa : bank.en}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function DatabaseScreen({ locale, bank, initialQuery = "", token }: { locale: Locale; bank: string; initialQuery?: string; token: string | null }) {
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState("");
  const [filters, setFilters] = useState<{ id: string; label: string }[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const title = banks.find((item) => item.id === bank);

  const run = async (query: string, nextFilter: string) => {
    setError("");
    try {
      const data = await cached(`db:${bank}:${query}:${nextFilter}:${locale}`, async () => {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const response = await fetch(`${API_URL}/api/mobile/v1/db?bank=${bank}&q=${encodeURIComponent(query)}&filter=${encodeURIComponent(nextFilter)}&lang=${locale}`, { headers });
        if (response.status === 403) throw new Error("locked");
        if (!response.ok) throw new Error("bad");
        return response.json() as Promise<{ hits: Hit[]; filters: { id: string; label: string }[] }>;
      });
      setHits(data.hits);
      setFilters(data.filters ?? []);
    } catch (err) {
      setError(err instanceof Error && err.message === "locked"
        ? (locale === "fa" ? "این بخش با اشتراک باز می‌شود." : "This section opens with a subscription.")
        : (locale === "fa" ? "داده در دسترس نیست." : "Data is unavailable."));
    }
  };

  useEffect(() => {
    void run(initialQuery, "").then(() => {
      const id = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") : null;
      if (id) void open(id);
    });
  }, [bank]);

  const open = async (id: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}/api/mobile/v1/db?bank=${bank}&id=${encodeURIComponent(id)}&lang=${locale}`, { headers });
    if (!response.ok) return;
    const data = (await response.json()) as { detail: Record<string, unknown> };
    setDetail(data.detail);
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{title ? (locale === "fa" ? title.fa : title.en) : bank}</Text>
      <TextInput value={q} onChangeText={setQ} placeholder={locale === "fa" ? "جستجو" : "Search"} style={styles.input} onSubmitEditing={() => void run(q, filter)} />
      <Pressable style={styles.primary} onPress={() => void run(q, filter)}><Text style={styles.primaryText}>{locale === "fa" ? "جستجو" : "Search"}</Text></Pressable>
      <ScrollView horizontal contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
        {filters.slice(0, 8).map((item) => (
          <Pressable key={item.id} style={[styles.chip, filter === item.id && styles.chipOn]} onPress={() => { setFilter(item.id); void run(q, item.id); }}>
            <Text style={[styles.chipText, filter === item.id && styles.chipTextOn]}>{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {!!error && <Text style={styles.warn}>{error}</Text>}
      {hits.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => void open(item.id)}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          {!!item.meta && <Text style={styles.meta}>{item.meta}</Text>}
          <Text style={styles.muted} numberOfLines={3}>{item.subtitle}</Text>
        </Pressable>
      ))}
      {detail && <AmarnamehOrCard locale={locale} detail={detail} />}
    </ScrollView>
  );
}

function AmarnamehOrCard({ locale, detail }: { locale: Locale; detail: Record<string, unknown> }) {
  const periods = Array.isArray(detail.periods) ? detail.periods as { period: string; units: number; companies: { name: string; share: number | null }[] }[] : [];
  if (!periods.length) {
    return (
      <View style={styles.result}>
        <Text style={styles.cardTitle}>{String(detail.title ?? "")}</Text>
        <Text style={styles.lead}>{String(detail.subtitle ?? "")}</Text>
      </View>
    );
  }
  const max = Math.max(...periods.map((row) => row.units), 1);
  return (
    <View style={styles.result}>
      <Text style={styles.cardTitle}>{String(detail.title ?? "")}</Text>
      <Text style={styles.muted}>{String(detail.ingredient ?? "")} · {String(detail.code ?? "")}</Text>
      <Text style={styles.meta}>{String(detail.status ?? "")}</Text>
      {periods.map((row) => (
        <View key={row.period} style={{ marginTop: 8 }}>
          <Text style={styles.muted}>{row.period} · {row.units.toLocaleString("en-US")}</Text>
          <View style={styles.barTrack}><View style={[styles.bar, { width: `${Math.max(8, (row.units / max) * 100)}%` }]} /></View>
        </View>
      ))}
      <Text style={styles.h2}>{locale === "fa" ? "شرکت‌ها" : "Companies"}</Text>
      {(periods[periods.length - 1]?.companies ?? []).map((company) => (
        <Text key={company.name} style={styles.muted}>{company.name}{company.share != null ? ` · ${company.share}%` : ""}</Text>
      ))}
    </View>
  );
}

export function MagazineArticle({ locale, slug }: { locale: Locale; slug: string }) {
  const bundled = beautyArticles.find((item) => item.slug === slug) ?? beautyArticles[0];
  const [article, setArticle] = useState(bundled);
  useEffect(() => {
    void cached(`article:${slug}`, async () => {
      const response = await fetch(`${API_URL}/api/mobile/v1/article?slug=${encodeURIComponent(slug)}`);
      if (!response.ok) throw new Error("bad");
      const data = (await response.json()) as { article?: typeof bundled };
      return data.article ?? bundled;
    }).then(setArticle).catch(() => undefined);
  }, [slug]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.kicker}>{article.category} · {article.dateFa}</Text>
      <Text style={styles.h1}>{article.title}</Text>
      <Text style={styles.lead}>{article.intro}</Text>
      {article.blocks.map((block, index) => {
        if (block.type === "h2" || block.type === "h3") return <Text key={index} style={styles.h2}>{block.text}</Text>;
        if (block.type === "ul" || block.type === "keys") return <View key={index}>{block.items.map((item) => <Text key={item} style={styles.lead}>• {item}</Text>)}</View>;
        if (block.type === "p" || block.type === "note" || block.type === "disclaimer") return <Text key={index} style={styles.lead}>{block.text}</Text>;
        return null;
      })}
      <Text style={styles.h2}>{locale === "fa" ? "منابع" : "References"}</Text>
      {article.references.map((ref) => <Text key={ref} style={styles.ref}>{ref}</Text>)}
      <Pressable style={styles.primary} onPress={() => void Share.share({ message: `${article.title}\nhttps://pharmavault.ir/fa/beauty/${article.slug}` })}>
        <Text style={styles.primaryText}>{locale === "fa" ? "اشتراک‌گذاری" : "Share"}</Text>
      </Pressable>
    </ScrollView>
  );
}

export function SubscriptionScreen({ locale, token }: { locale: Locale; token: string | null }) {
  const [message, setMessage] = useState("");
  const plans = [
    { id: "individual", fa: "فردی", en: "Individual" },
    { id: "pharmacy", fa: "داروخانه", en: "Pharmacy" },
    { id: "team", fa: "تیمی و خارج از کشور", en: "Team and outside Iran" },
  ];
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{locale === "fa" ? "اشتراک" : "Subscription"}</Text>
      <Text style={styles.lead}>
        {STORE === "direct"
          ? (locale === "fa" ? "پرداخت این نسخه از همان مسیر سایت انجام می‌شود. تعرفه خارج از کشور برای شماره بین‌المللی اعمال می‌شود." : "This build uses the website payment flow. The overseas tariff applies to an international number.")
          : (locale === "fa" ? "نسخه فروشگاهی فقط پرداخت درون‌برنامه‌ای همان فروشگاه را نشان می‌دهد." : "A store build shows only that store's in-app billing.")}
      </Text>
      {plans.map((plan) => (
        <Pressable
          key={plan.id}
          style={styles.card}
          onPress={() => {
            if (!token) { setMessage(locale === "fa" ? "ابتدا وارد حساب شوید." : "Sign in first."); return; }
            void startPurchase(token, plan.id, 1, locale).then((result) => {
              setMessage(result.message);
              if (result.ok && result.payUrl) void Linking.openURL(result.payUrl);
            });
          }}
        >
          <Text style={styles.cardTitle}>{locale === "fa" ? plan.fa : plan.en}</Text>
        </Pressable>
      ))}
      {!!message && <Text style={styles.muted}>{message}</Text>}
    </ScrollView>
  );
}

const font = "Estedad";
const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 36 },
  kicker: { color: colors.capsule500, fontWeight: "700", marginBottom: 4, fontFamily: font },
  h1: { fontSize: 24, fontWeight: "700", color: colors.vault900, marginBottom: 8, fontFamily: font },
  h2: { fontSize: 17, fontWeight: "700", color: colors.molecule500, marginTop: 14, marginBottom: 6, fontFamily: font },
  lead: { color: colors.ink, lineHeight: 26, marginBottom: 8, fontFamily: font },
  card: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 10 },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.molecule50, alignItems: "center", justifyContent: "center" },
  iconText: { color: colors.molecule500, fontWeight: "700", fontSize: 12 },
  cardTitle: { color: colors.vault900, fontWeight: "700", fontFamily: font },
  muted: { color: colors.muted, marginTop: 4, fontFamily: font, lineHeight: 22 },
  meta: { color: colors.capsule500, marginTop: 4, fontFamily: font },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12, color: colors.ink, fontFamily: font },
  primary: { backgroundColor: colors.vault900, borderRadius: 999, padding: 13, alignItems: "center", marginTop: 10 },
  primaryText: { color: colors.white, fontWeight: "700", fontFamily: font },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.molecule500, borderColor: colors.molecule500 },
  chipText: { color: colors.ink, fontSize: 12, fontFamily: font },
  chipTextOn: { color: colors.white },
  warn: { color: colors.danger, marginVertical: 8, fontFamily: font },
  result: { backgroundColor: colors.molecule50, borderRadius: 18, padding: 14, marginTop: 8 },
  barTrack: { height: 8, backgroundColor: colors.line, borderRadius: 99, marginTop: 4 },
  bar: { height: 8, backgroundColor: colors.molecule500, borderRadius: 99 },
  ref: { color: colors.muted, lineHeight: 22, marginBottom: 6, fontFamily: font },
});
