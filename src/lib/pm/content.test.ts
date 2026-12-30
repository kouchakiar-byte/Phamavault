import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const site = readFileSync(new URL("../../content/site.ts", import.meta.url), "utf8");
const sections = readFileSync(new URL("../../content/sections.ts", import.meta.url), "utf8");
const legal = readFileSync(new URL("../../content/legal.ts", import.meta.url), "utf8");
const homeRoles = readFileSync(new URL("../../content/home-roles.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../../components/pm/workspace.tsx", import.meta.url), "utf8");

test("stability calendar identifies its fixed legacy planning template and regional implementation", () => {
  assert.match(workspace, /Q1A\(R2\) legacy planning template/);
  assert.match(workspace, /Step 4.*regional Step 5/);
  assert.match(workspace, /approved study protocol/);
  assert.match(workspace, /پروتکل مصوب مطالعه/);
  assert.match(sections, /stability calendar based on a legacy Q1A\(R2\) template/);
});

test("CTD delivery target depends on complete information and confirmed scope", () => {
  for (const content of [site, sections, legal, homeRoles]) {
    assert.match(content, /5 working days.*complete information.*confirmed scope/i);
    assert.match(content, /5 روز کاری.*اطلاعات کامل.*تأیید دامنه/);
    assert.doesNotMatch(content, /just 5 working days|فقط در 5 روز کاری/);
  }
  assert.doesNotMatch(site, /ready for submission/);
});

test("enterprise offer describes documented subscription and project permissions", () => {
  assert.match(sections, /subscription member management and project owner\/editor permissions/);
  assert.doesNotMatch(sections, /role-based permissions/);
});

test("formulation design describes starting guidance rather than a validated release formula", () => {
  assert.match(sections, /not a validated formula or product release specification/);
  assert.match(site, /starting formulation guidance/);
});

test("catalog maintenance does not imply daily verification of every supplier record", () => {
  assert.match(site, /Last bank update/);
  assert.match(site, /آخرین به‌روزرسانی بانک/);
  assert.match(site, /not verification of every record/);
});

const accountContent = readFileSync(new URL("../../content/account.ts", import.meta.url), "utf8");
const homepage = readFileSync(new URL("../../app/[lang]/page.tsx", import.meta.url), "utf8");

test("calculator example notice describes both limited free access and subscription", () => {
  assert.doesNotMatch(accountContent, /Entering your own data is for subscribers|وارد کردن داده‌های خودتان ویژه مشترکین است/);
  assert.match(accountContent, /available free allowance or an active subscription/);
  assert.match(accountContent, /سهمیه رایگان موجود یا اشتراک فعال/);
});

test("formulation homepage distinguishes base templates from advisor forms", () => {
  assert.match(homepage, /formGroups\.reduce\(/);
  assert.match(homepage, /starting templates.*advisor forms/);
  assert.match(homepage, /الگوی پایه.*گزینه در مشاور/);
});

test("the homepage intro uses the selected researcher photo as a full uncropped image", () => {
  assert.match(homepage, /import homeResearchPhoto from "@\/assets\/photos\/home-research-team\.webp"/);
  assert.match(homepage, /<Image\s+src=\{homeResearchPhoto\}[\s\S]*?className="h-auto w-full rounded-3xl/);
  assert.match(site, /Three pharmaceutical researchers discussing a sample vial/);
});

test("homepage scientific variant has four distinct readable palettes and retains its approved structure", () => {
  const css = readFileSync(new URL("../../app/[lang]/home-scientific.module.css", import.meta.url), "utf8");
  const palettes = [...css.matchAll(/--home-group:\s*(#[0-9a-f]{6})\s*;/gi)].map((entry) => entry[1]);
  assert.equal(palettes.length, 4);
  assert.equal(new Set(palettes).size, 4);
  const tints = [...css.matchAll(/--home-soft:\s*(#[0-9a-f]{6})\s*;/gi)].map((entry) => entry[1]);
  assert.equal(tints.length, 4);
  const luminance = (hex: string) => {
    const rgb = hex.slice(1).match(/.{2}/g)!.map((v) => {
      const s = parseInt(v, 16) / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  for (const [index, color] of palettes.entries()) {
    assert.ok(1.05 / (luminance(color) + 0.05) >= 4.5, color + " on white");
    assert.ok((luminance(tints[index]) + 0.05) / (luminance(color) + 0.05) >= 4.5, color + " on tint");
  }
  assert.match(homepage, /import homeStyle from "\.\/home-scientific\.module\.css"/);
  assert.match(homepage, /data-home-group=\{theme\.key\}/);
  assert.match(homepage, /<DnaHelix\s+orientation="horizontal"/);
  assert.match(homepage, /src="\/pv-sections-team\.webp"/);
  assert.match(homepage, /href="\/fa\/beauty"/);
  assert.match(homepage, /homeStyle\.cardAction/);
  assert.doesNotMatch(css, /@import|https?:\/\/(?!www\.w3\.org)/i);
});
