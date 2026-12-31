import { account } from "@/content/account";
import { navGroups } from "@/content/nav-groups";
import { sections } from "@/content/sections";
import { copy, siteConfig } from "@/content/site";
import { subscriptionDiscount, subscriptionPrices } from "@/content/subscription-prices";

const toman = (n: number) => n.toLocaleString("en-US");

function pathFor(locale: "fa" | "en", href: string): string {
  if (href.startsWith("#")) return `/${locale}${href}`;
  if (href.startsWith("/")) return href;
  return `/${locale}/${href.replace(/^\//, "")}`;
}

/**
 * Compact site facts for the support prompt. Every line is taken from the
 * published nav, section, plan and contact data; nothing here is invented.
 */
export function supportKnowledge(locale: "fa" | "en"): string {
  const lang = locale;
  const groups = navGroups
    .map((group) => {
      const items = group.items
        .map((item) => {
          const where = item.comingSoon
            ? "coming soon"
            : item.absoluteHref
              ? item.absoluteHref
              : item.href
                ? pathFor(lang, item.href)
                : "listed, no page yet";
          return `  - ${item.label.en} / ${item.label.fa} → ${where}`;
        })
        .join("\n");
      const heading = group.href ? `${group.title.en} / ${group.title.fa} → ${pathFor(lang, group.href)}` : `${group.title.en} / ${group.title.fa}`;
      return `${heading}\n${items}`;
    })
    .join("\n");

  const sectionLines = sections
    .map((section) => `- ${section.title.en} / ${section.title.fa} → ${pathFor(lang, section.href)}: ${section.description.en}`)
    .join("\n");

  const phones = [siteConfig.contact.landline, siteConfig.contact.phone].filter(Boolean).join(" · ");

  return [
    `Site: ${siteConfig.name} (${siteConfig.domain}). Locales: /fa (RTL) and /en (LTR).`,
    "",
    "Navigation groups and pages:",
    groups,
    "",
    "Home-page sections:",
    sectionLines,
    "",
    "How to find calculators and databases:",
    `- Pharmaceutical calculators: ${pathFor(lang, "tools")} (Calculations / محاسبات داروسازی).`,
    `- API database: ${pathFor(lang, "materials")}.`,
    `- Excipients database: ${pathFor(lang, "excipients")}.`,
    `- Supplier bank: ${pathFor(lang, "suppliers")}.`,
    `- Site search: ${pathFor(lang, "search")}.`,
    `- PharmaVault AI (technical questions, not this support panel): ${pathFor(lang, "ai")}.`,
    `- Pharmacy tools: ${pathFor(lang, "pharmacy")}, interactions ${pathFor(lang, "pharmacy/interactions")}, children's oral dose by weight ${pathFor(lang, "pharmacy/pediatric-dose")}.`,
    "",
    "Accounts:",
    `- Sign in with mobile number and password: ${pathFor(lang, "account/login")}. ${account.auth.loginLead.en}`,
    `- Register with mobile number and email: ${pathFor(lang, "account/register")}. ${account.auth.registerLead.en}`,
    `- Password reset is email-only: ${pathFor(lang, "account/forgot")}. ${account.reset.forgotLead.en}`,
    `- Each account is active on one device at a time.`,
    `- Free account: every section on 2 days each month.`,
    "",
    "Subscriptions and payment (Toman per month):",
    `- Individual: ${toman(subscriptionPrices.full)} (${subscriptionDiscount}% off ${toman(subscriptionPrices.fullList)}). 1 user on 1 IP. 11 sections, AI included. Periods: 1, 3, 6 or 12 months.`,
    `- Team / Organisation: ${toman(subscriptionPrices.team)} for ${subscriptionPrices.teamUsers} users (${subscriptionDiscount}% off ${toman(subscriptionPrices.teamList)}). Each extra user from the 7th: ${toman(subscriptionPrices.extraUser)} per month. 12 sections, including R&D project management. Dedicated support.`,
    `- Pharmacy: ${toman(subscriptionPrices.pharmacy)} (${subscriptionDiscount}% off ${toman(subscriptionPrices.pharmacyList)}). 1 user on 1 IP. 12 sections, pharmacy included.`,
    `- Outside Iran: ${account.buy.internationalHint.en}. Charged at the full team list price ${toman(subscriptionPrices.teamList)} Toman per month. ${account.buy.internationalCheckoutHint.en} Checkout: ${pathFor(lang, "account/buy")}?plan=international.`,
    `- Buy: ${pathFor(lang, "account/buy")}. Online payment uses Zarinpal when it is enabled; companies can request a pro-forma invoice and pay by bank transfer.`,
    `- Failed online payment: if money was taken, the bank returns it within 72 hours.`,
    `- Plans overview: ${pathFor(lang, "#plans")}.`,
    "",
    "Enterprise solutions (ordered separately or with the team plan):",
    ...copy.plans.orders.map((order) => `- ${order.title.en} / ${order.title.fa}: ${order.text.en}`),
    `- CTD dossier compilation: ${pathFor(lang, "#ctd")}. Target of 5 working days after complete information and confirmed scope.`,
    `- Enterprise: ${pathFor(lang, "#enterprise")}.`,
    "",
    "Human contact:",
    `- Contact page: ${pathFor(lang, "contact")}.`,
    `- Email: ${siteConfig.email}.`,
    phones ? `- Phone: ${phones}.` : "- Phone: not published.",
    siteConfig.contact.address ? `- Address: ${siteConfig.contact.address}.` : "",
    `- Hours: ${siteConfig.contact.hours.en} / ${siteConfig.contact.hours.fa}.`,
    "",
    "FAQ:",
    ...copy.faq.items.map((item) => `- ${item.q.en} ${item.a.en}`),
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export function supportContact(locale: "fa" | "en") {
  return {
    page: pathFor(locale, "contact"),
    email: siteConfig.email,
    phones: [siteConfig.contact.landline, siteConfig.contact.phone].filter((n): n is string => Boolean(n)),
    hours: siteConfig.contact.hours[locale],
    address: siteConfig.contact.address,
  };
}
