import type { LucideIcon } from "lucide-react";
import {
  Atom,
  BarChart3,
  BookMarked,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  ClipboardCheck,
  Download,
  Factory,
  FileCheck,
  FilePlus2,
  FlaskConical,
  FolderKanban,
  Layers,
  Newspaper,
  Pill,
  ShieldCheck,
  Sparkles,
  TestTubes,
} from "lucide-react";
import { bi, type Bi } from "@/i18n/bi";
import type { Locale } from "@/i18n/config";
import { isolateLatin } from "@/lib/bidi";

export type NavItem = {
  key: string;
  /** Path below the locale root, or `#…` for a home-page anchor. Omitted when the item is not a link. */
  href?: string;
  /** Absolute path that does not take a locale prefix, such as the Persian beauty magazine. */
  absoluteHref?: string;
  label: Bi;
  icon: LucideIcon;
  comingSoon?: boolean;
  /** Matching home-page section slug, when the item is one of the platform sections. */
  sectionSlug?: string;
};

export type NavGroup = {
  key: string;
  title: Bi;
  /** When set, the group heading is a link to this path. */
  href?: string;
  items: NavItem[];
};

/** Shared «به‌زودی / Coming soon» badge for items that are not published yet. */
export const comingSoonLabel = bi("Coming soon", "به‌زودی");

/** Magazine name used in the menu, footer and homepage. */
export const beautyMagazine = {
  href: "/fa/beauty",
  title: bi("PharmaVault Beauty Magazine", "مجله فارماوالت بیوتی"),
} as const;

/**
 * Owner-approved site structure. Header, footer and homepage all read this list
 * so the group names and order stay the same.
 */
export const navGroups: NavGroup[] = [
  {
    key: "ai",
    title: bi("PharmaVault AI", "هوش مصنوعی فارماوالت (PharmaVault AI)"),
    href: "ai",
    items: [
      {
        key: "ai",
        href: "ai",
        label: bi("PharmaVault AI", "هوش مصنوعی فارماوالت"),
        icon: Sparkles,
        sectionSlug: "ai",
      },
    ],
  },
  {
    key: "supply",
    title: bi("Supply Chain", "بازرگانی و تأمین (Supply Chain)"),
    items: [
      {
        key: "suppliers",
        href: "suppliers",
        label: bi("Pharmaceutical Raw Material Supplier Bank", "بانک تأمین‌کنندگان مواد اولیه دارویی"),
        icon: Factory,
        sectionSlug: "suppliers",
      },
    ],
  },
  {
    key: "rnd",
    title: bi("R&D", "تحقیق و توسعه (R&D)"),
    items: [
      {
        key: "materials",
        href: "materials",
        label: bi("API Database", "پایگاه داده مواد مؤثره (API)"),
        icon: Atom,
        sectionSlug: "materials",
      },
      {
        key: "excipients",
        href: "excipients",
        label: bi("Excipients Database", "پایگاه داده مواد جانبی (Excipients)"),
        icon: Layers,
        sectionSlug: "excipients",
      },
      {
        key: "formulation",
        href: "formulation",
        label: bi("Intelligent Formulation Design", "طراحی هوشمند فرمولاسیون"),
        icon: FlaskConical,
        sectionSlug: "formulation",
      },
      {
        key: "tools",
        href: "tools",
        label: bi("Pharmaceutical Calculations", "محاسبات داروسازی"),
        icon: Calculator,
        sectionSlug: "tools",
      },
      {
        key: "projects",
        href: "projects",
        label: bi("R&D Project Management", "مدیریت پروژه‌های R&D"),
        icon: FolderKanban,
        sectionSlug: "projects",
      },
    ],
  },
  {
    key: "qc",
    title: bi("QC", "کنترل کیفیت (QC)"),
    items: [
      {
        key: "qc",
        href: "qc",
        label: bi("QC Analysis and Methods", "آنالیز و روش‌های کنترل کیفیت"),
        icon: TestTubes,
        sectionSlug: "qc",
      },
      {
        key: "coa-builder",
        href: "coa-builder",
        label: bi("CoA Builder", "ساخت گواهی آنالیز (CoA)"),
        icon: FilePlus2,
      },
      {
        key: "qc-calculators",
        href: "tools",
        label: bi("Smart Calculators", "ماشین‌حساب‌های هوشمند"),
        icon: Calculator,
      },
    ],
  },
  {
    key: "qa",
    title: bi("QA", "تضمین کیفیت (QA)"),
    items: [
      {
        key: "qa",
        href: "qa",
        label: bi("SOPs and GMP", "دستورالعمل‌های استاندارد (SOP) و GMP"),
        icon: ShieldCheck,
        sectionSlug: "qa",
      },
    ],
  },
  {
    key: "ra",
    title: bi("RA", "امور رگولاتوری (RA)"),
    items: [
      {
        key: "regulatory",
        href: "regulatory",
        label: bi("ICH and CTD Guides", "راهنماهای ICH و CTD"),
        icon: FileCheck,
        sectionSlug: "regulatory",
      },
      {
        key: "ctd",
        href: "#ctd",
        label: bi("CTD Dossier Compilation", "تدوین پرونده ثبت (CTD)"),
        icon: ClipboardCheck,
        sectionSlug: "ctd",
      },
      {
        key: "references",
        href: "references",
        label: bi("References and Pharmacopoeias", "رفرنس‌ها و فارماکوپه‌ها"),
        icon: BookMarked,
        sectionSlug: "references",
      },
    ],
  },
  {
    key: "pharmacy",
    title: bi("Pharmacy", "داروخانه و بالینی (Pharmacy)"),
    href: "pharmacy",
    items: [
      {
        key: "pharmacy-interactions",
        href: "pharmacy/interactions",
        label: bi("Drug Interaction Checker", "بررسی تداخلات دارویی"),
        icon: Pill,
      },
      {
        key: "pharmacy-supplements",
        href: "pharmacy/supplements",
        label: bi("Supplement and Herbal–Drug Interactions", "تداخل مکمل‌ها و داروهای گیاهی با دارو"),
        icon: Pill,
      },
      {
        key: "pharmacy-pediatric-dose",
        href: "pharmacy/pediatric-dose",
        label: bi("Children's Oral Dose by Weight", "محاسبه دوز خوراکی کودکان بر اساس وزن"),
        icon: Pill,
      },
      {
        key: "pharmacy-leaflets",
        href: "pharmacy/leaflets",
        label: bi("Patient Education Leaflets", "بروشور آموزش بیمار"),
        icon: Pill,
      },
    ],
  },
  {
    key: "bd",
    title: bi("BD", "تحلیل بازار دارویی ایران (BD)"),
    items: [
      {
        key: "bd-dashboard",
        href: "bd",
        label: bi("Pharmaceutical Statistics Dashboard", "داشبورد آمارنامه دارویی"),
        icon: BarChart3,
      },
    ],
  },
  {
    key: "education",
    title: bi("Education", "آموزش (Education)"),
    items: [
      {
        key: "weekly",
        absoluteHref: "/fa/weekly",
        label: bi("Weekly Research Bulletin (Persian)", "خبرنامه هفتگی پژوهش داروسازی"),
        icon: Newspaper,
      },
      {
        key: "chemistry-lab",
        href: "chemistry-lab",
        label: bi("Medicinal Chemistry Lab", "آزمایشگاه شیمی دارویی"),
        icon: FlaskConical,
      },
      {
        key: "handbooks",
        href: "handbooks",
        label: bi("Technical Handbooks", "هندبوک‌های تخصصی"),
        icon: BookOpen,
        sectionSlug: "handbooks",
      },
      {
        key: "free-handbooks",
        href: "free-handbooks",
        label: bi("Free Handbook", "هندبوک رایگان"),
        icon: Download,
      },
      {
        key: "interview",
        href: "interview",
        label: bi("Interview Preparation", "آمادگی مصاحبه"),
        icon: BriefcaseBusiness,
      },
    ],
  },
];

/** Locale text with Latin runs isolated inside Persian. */
export function navText(text: Bi, locale: Locale): string {
  return locale === "fa" ? isolateLatin(text.fa) : text.en;
}

export function navItemHref(locale: Locale, item: NavItem): string | null {
  if (item.comingSoon) return null;
  if (item.absoluteHref) return item.absoluteHref;
  if (!item.href) return null;
  if (item.href.startsWith("#")) return `/${locale}${item.href}`;
  return `/${locale}/${item.href.replace(/^\//, "")}`;
}

export function navGroupHref(locale: Locale, group: NavGroup): string | null {
  if (!group.href) {
    if (group.items.length === 1) return navItemHref(locale, group.items[0]);
    return `/${locale}#group-${group.key}`;
  }
  if (group.href.startsWith("#")) return `/${locale}${group.href}`;
  return `/${locale}/${group.href.replace(/^\//, "")}`;
}
