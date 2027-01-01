import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ingredientRules } from "../../src/data/supplement-rules";
import { checkAll, parseQuery, type PairResult } from "../../src/lib/interactions";
import { ingredient } from "../../src/lib/supplement-check";
import type { Locale } from "./copy";
import { colors } from "./theme";

const severityFa: Record<string, string> = {
  contraindicated: "منع مصرف هم‌زمان",
  major: "شدید",
  moderate: "متوسط",
  minor: "خفیف",
};
const gradeFa: Record<string, string> = { strong: "قوی", moderate: "متوسط", weak: "ضعیف" };

const norm = (s: string) => s.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[‌\s]+/g, " ").trim();

export function DrugInteractions({ locale, initial = "" }: { locale: Locale; initial?: string }) {
  const [q, setQ] = useState(initial);
  const parsed = useMemo(() => parseQuery(q), [q]);
  const result = useMemo(() => (parsed.found.length >= 2 ? checkAll(parsed.found) : null), [parsed]);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{locale === "fa" ? "بررسی تداخلات دارویی" : "Drug interaction checker"}</Text>
      <Text style={styles.lead}>
        {locale === "fa" ? "نام داروها را با «و» یا «با» جدا کنید. نتیجه از همان پایگاه سایت است." : "Separate medicine names with “and”. Results use the same site database."}
      </Text>
      <TextInput value={q} onChangeText={setQ} placeholder={locale === "fa" ? "مثلاً وارفارین و ایبوپروفن" : "e.g. warfarin and ibuprofen"} style={styles.input} />
      {parsed.unknown.length > 0 && q.trim().length > 2 && (
        <Text style={styles.warn}>{locale === "fa" ? `شناخته نشد: ${parsed.unknown.join("، ")}` : `Not recognised: ${parsed.unknown.join(", ")}`}</Text>
      )}
      {result?.pairs.map((pair) => <PairCard key={`${pair.a.id}-${pair.b.id}`} pair={pair} locale={locale} />)}
      {result && result.pairs.length === 0 && (
        <Text style={styles.muted}>{locale === "fa" ? "در این پایگاه برای این جفت تداخلی ثبت نشده است. این به معنی نبود تداخل نیست." : "No interaction is recorded for these pairs. This does not prove there is none."}</Text>
      )}
    </ScrollView>
  );
}

function PairCard({ pair, locale }: { pair: PairResult; locale: Locale }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{pair.a[locale]} + {pair.b[locale]}</Text>
      {pair.rules.map((rule) => (
        <View key={rule.id} style={styles.rule}>
          <Text style={styles.badge}>{locale === "fa" ? severityFa[rule.severity] ?? rule.severity : rule.severity}</Text>
          <Text style={styles.body}>{rule.effect[locale]}</Text>
          <Text style={styles.body}>{rule.management[locale]}</Text>
        </View>
      ))}
    </View>
  );
}

export function SupplementInteractions({ locale, initial = "" }: { locale: Locale; initial?: string }) {
  const [q, setQ] = useState(initial);
  const query = norm(q);
  const rows = ingredientRules.filter((rule) => {
    if (query.length < 2) return false;
    const names = rule.ing.flatMap((id) => {
      const item = ingredient(id);
      return [item.fa, item.en, ...(item.aka ?? [])];
    });
    return [rule.drugs.fa, rule.drugs.en, rule.id, ...names].some((s) => norm(s).includes(query));
  }).slice(0, 12);
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.h1}>{locale === "fa" ? "تداخل مکمل‌ها و داروهای گیاهی با دارو" : "Supplement and herbal–drug interactions"}</Text>
      <Text style={styles.lead}>
        {locale === "fa"
          ? "درجه شواهد از شدت جدا است. نبود یک مورد در پایگاه به معنی نبود تداخل نیست."
          : "Evidence grade is separate from severity. Absence from the database is not proof of no interaction."}
      </Text>
      <TextInput value={q} onChangeText={setQ} placeholder={locale === "fa" ? "مکمل، گیاه یا دارو" : "Supplement, herb or medicine"} style={styles.input} />
      {query.length >= 2 && rows.length === 0 && (
        <Text style={styles.muted}>{locale === "fa" ? "موردی پیدا نشد. این به معنی نبود تداخل نیست." : "No match. This does not prove there is no interaction."}</Text>
      )}
      {rows.map((rule) => (
        <View key={rule.id} style={styles.card}>
          <Text style={styles.title}>{rule.ing.map((id) => ingredient(id)[locale]).join(locale === "fa" ? "، " : ", ")}</Text>
          <Text style={styles.badge}>{severityFa[rule.severity]} · {locale === "fa" ? "درجه شواهد" : "Evidence"} {gradeFa[rule.grade] ?? rule.grade}</Text>
          {rule.primarySource !== "verified" && <Text style={styles.warn}>{rule.primarySource}</Text>}
          <Text style={styles.body}>{rule.drugs[locale]}</Text>
          <Text style={styles.body}>{rule.effect[locale]}</Text>
          <Text style={styles.body}>{rule.action[locale]}</Text>
          {rule.refs.slice(0, 3).map((ref) => (
            <Text key={ref.url} style={styles.ref}>{ref.citation || ref.label}</Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const font = "Estedad";
const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 32 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.vault900, marginBottom: 8, fontFamily: font },
  lead: { color: colors.ink, lineHeight: 24, marginBottom: 12, fontFamily: font },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 10, color: colors.ink, marginBottom: 12, fontFamily: font },
  card: { backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 8 },
  rule: { borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8, marginTop: 8 },
  title: { color: colors.vault900, fontWeight: "700", fontFamily: font, marginBottom: 4 },
  badge: { color: colors.molecule500, fontWeight: "700", marginBottom: 6, fontFamily: font },
  body: { color: colors.ink, lineHeight: 22, marginBottom: 4, fontFamily: font },
  ref: { color: colors.muted, fontSize: 12, marginTop: 4, fontFamily: font },
  muted: { color: colors.muted, marginTop: 6, fontFamily: font },
  warn: { color: colors.danger, marginBottom: 6, fontFamily: font },
});
