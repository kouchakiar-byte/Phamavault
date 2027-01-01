import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as interactions from "./interactions.ts";
import * as supplementRules from "../data/supplement-rules.ts";
import * as supplementCheck from "./supplement-check.ts";
import * as theme from "../../mobile/src/theme.ts";

// Execute the actual native screen with the actual local matcher. Replace
// only the React Native view primitives so the root Node check can render text
// without an Expo runtime, emulator or device. This is a render-contract test.
const require = createRequire(import.meta.url);
const host = ({ children }: { children?: ReactNode }) => createElement("div", null, children);
const primitives = { View: host, ScrollView: host, Text: host, TextInput: () => null, StyleSheet: { create: <T>(styles: T) => styles } };
const modules: Record<string, unknown> = {
  react: require("react"),
  "react/jsx-runtime": require("react/jsx-runtime"),
  "react-native": primitives,
  "../../src/lib/interactions": interactions,
  "../../src/data/supplement-rules": supplementRules,
  "../../src/lib/supplement-check": supplementCheck,
  "./theme": theme,
};
const code = ts.transpileModule(readFileSync(new URL("../../mobile/src/pharmacy.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const exports = {} as { DrugInteractions: ComponentType<{ locale: "en" | "fa"; initial: string }> };
new Function("require", "exports", code)((id: string) => {
  if (!Object.hasOwn(modules, id)) throw new Error(`Unexpected native-screen import: ${id}`);
  return modules[id];
}, exports);
const render = (locale: "en" | "fa", initial: string) => renderToStaticMarkup(createElement(exports.DrugInteractions, { locale, initial }));

test("native pharmacy renders both severe independent methadone–clarithromycin interactions", () => {
  for (const [locale, input, qt, respiratory] of [
    ["en", "methadone and clarithromycin", "Additive QT prolongation", "fatal respiratory depression possible"],
    ["fa", "متادون و کلاریترومایسین", "طولانی‌شدن افزایشی QT", "احتمال دپرسیون تنفسی کشنده"],
  ] as const) {
    const html = render(locale, input);
    assert.ok(html.includes(qt));
    assert.ok(html.includes(respiratory), `${locale}: a separate severe interaction was hidden`);
    assert.ok(html.includes(locale === "fa" ? "هنگام قطع مهارکننده" : "when the inhibitor is stopped"));
    assert.ok(html.includes(locale === "fa" ? "نوار قلب پایه و پیگیری" : "baseline and follow-up ECG"));
    assert.equal(html.split(locale === "fa" ? ">شدید<" : ">major<").length - 1, 2,
      "Each rule must have its own severity badge in the selected language");
    assert.ok(html.indexOf(qt) < html.indexOf(respiratory), "Retain the matcher's ordered topics");
  }
});

test("native pharmacy preserves the no-record warning, not a clearance", () => {
  assert.match(render("en", "paracetamol and amoxicillin"), /This does not prove there is none/);
});
