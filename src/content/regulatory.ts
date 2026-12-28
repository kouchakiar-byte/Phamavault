import { bi, type Bi } from "@/i18n/bi";

/*
 * Regulatory & ICH hub: eight pillars, foundations copy, and official sources.
 * Statuses were checked against ich.org, ema.europa.eu and fda.gov in December 2026.
 * Persian strings are plain text; pages isolate Latin and numeric runs.
 */

export type Card = { k: string; v: Bi };
export type TableBlock = { cols: Bi[]; rows: (string | Bi)[][] };
export type LinkItem = { href: string; label: Bi; external?: boolean };
export type Section = {
  id: string;
  title: Bi;
  lead?: Bi;
  bullets?: Bi[];
  cards?: Card[];
  table?: TableBlock;
  links?: LinkItem[];
};

export const regulatoryHub = {
  title: bi("Regulatory affairs (RA): CTD, ICH and the product lifecycle", "امور رگولاتوری (RA): CTD، ICH و چرخه عمر فرآورده"),
  lead: bi(
    "An eight-part regulatory hub: ICH foundations, the CTD and eCTD dossier, API source qualification, development and specifications, ICH Q1 (2026) stability, impurities and nitrosamines, analytical methods and bioequivalence, and post-approval change.",
    "هاب هشت‌بخشی رگولاتوری: مبانی ICH، پرونده CTD و eCTD، احراز منبع API، توسعه و Specification، پایداری ICH Q1 (2026)، ناخالصی‌ها و نیتروزآمین‌ها، روش‌های آنالیز و Bioequivalence، و تغییرات پس از تأیید.",
  ),
  note: bi(
    "Summaries are PharmaVault’s own explanations of the official texts. Confirm every filing decision against the current ICH guideline, the regional authority and, in Iran, the current notices of the Iran FDA (fda.gov.ir).",
    "این خلاصه‌ها توضیح خود PharmaVault از متون رسمی است. هر تصمیم ثبت باید با متن جاری راهنمای ICH، مرجع منطقه‌ای و در ایران با اطلاعیه‌های جاری سازمان غذا و دارو (fda.gov.ir) تطبیق داده شود.",
  ),
  pillarsTitle: bi("Eight regulatory pillars", "هشت رکن رگولاتوری"),
  foundationsTitle: bi("Regulatory foundations and the ICH roadmap", "مبانی رگولاتوری و نقشه راه ICH"),
  ichTitle: bi("ICH guidelines: status, practical use and CTD mapping", "راهنماهای ICH: وضعیت، کاربرد عملی و نگاشت به CTD"),
  ichLead: bi(
    "Search by code or topic, and filter by Quality, Safety, Efficacy or Multidisciplinary. Statuses are those published by ICH as of December 2026.",
    "با کد یا موضوع جستجو کنید و بر اساس Quality، Safety، Efficacy یا Multidisciplinary فیلتر کنید. وضعیت‌ها همان موارد منتشرشده ICH تا December 2026 است.",
  ),
  refsTitle: bi("References and official sources", "مراجع و منابع رسمی"),
  category: bi("Category", "دسته"),
  allCategories: bi("All categories", "همه دسته‌ها"),
  status: bi("Status (December 2026)", "وضعیت (December 2026)"),
  summary: bi("Practical summary", "خلاصه کاربردی"),
  ctdMap: bi("CTD mapping", "نگاشت CTD"),
  official: bi("Official page", "صفحه رسمی"),
  open: bi("Open", "مشاهده"),
  back: bi("Regulatory hub", "هاب رگولاتوری"),
};

export const foundations: Section[] = [
  {
    id: "ich-structure",
    title: bi("What ICH is", "ICH چیست"),
    lead: bi(
      "The International Council for Harmonisation of Technical Requirements for Pharmaceuticals for Human Use (ICH) writes the quality, safety, efficacy and multidisciplinary guidelines that most marketing applications follow. Regional authorities then implement those guidelines at Step 5.",
      "شورای بین‌المللی هماهنگ‌سازی الزامات فنی داروهای انسانی (ICH) راهنماهای کیفیت، ایمنی، اثربخشی و چندرشته‌ای را تدوین می‌کند که بیشتر پرونده‌های ثبت از آن‌ها پیروی می‌کنند. مراجع منطقه‌ای سپس این راهنماها را در Step 5 اجرا می‌کنند.",
    ),
    cards: [
      { k: "Q — Quality", v: bi("Stability, analytical validation, impurities, specifications, GMP for APIs, pharmaceutical development, QRM, the pharmaceutical quality system and lifecycle tools (Q1–Q14).", "پایداری، Validation آنالیز، ناخالصی‌ها، Specification، GMP مواد مؤثره، توسعه دارویی، QRM، سیستم کیفیت دارویی و ابزارهای چرخه عمر (Q1 تا Q14).") },
      { k: "S — Safety", v: bi("Nonclinical safety, including carcinogenicity, genotoxicity, toxicokinetics and biotechnology-derived products.", "ایمنی غیربالینی، شامل سرطان‌زایی، سمیت ژنی، توکسیکوکینتیک و فرآورده‌های مشتق از بیوتکنولوژی.") },
      { k: "E — Efficacy", v: bi("Clinical study design, statistics, GCP and population-specific topics. E6(R3) is the current GCP guideline.", "طراحی مطالعه بالینی، آمار، GCP و موضوعات جمعیتی. E6(R3) راهنمای جاری GCP است.") },
      { k: "M — Multidisciplinary", v: bi("CTD (M4), MedDRA, eCTD (M8), BCS biowaivers (M9), bioanalysis (M10), bioequivalence (M13) and related topics.", "CTD (M4)، MedDRA، eCTD (M8)، Biowaiver بر پایه BCS (M9)، Bioanalysis (M10)، Bioequivalence (M13) و موضوعات مرتبط.") },
    ],
  },
  {
    id: "steps",
    title: bi("ICH Steps 1 to 5", "مراحل 1 تا 5 ICH"),
    table: {
      cols: [bi("Step", "مرحله"), bi("What happens", "آنچه رخ می‌دهد")],
      rows: [
        ["Step 1", bi("The Expert Working Group reaches consensus on a draft technical document.", "گروه کاری تخصصی بر پیش‌نویس سند فنی به اجماع می‌رسد.")],
        ["Step 2a / 2b", bi("The Assembly endorses the draft (2a) and releases it for public consultation (2b).", "مجمع پیش‌نویس را تأیید می‌کند (2a) و برای مشاوره عمومی منتشر می‌کند (2b).")],
        ["Step 3", bi("Regional consultation comments are reviewed and the draft is revised.", "نظرات مشاوره منطقه‌ای بررسی و پیش‌نویس بازنگری می‌شود.")],
        ["Step 4", bi("The ICH Assembly adopts the harmonised guideline.", "مجمع ICH راهنمای هماهنگ‌شده را می‌پذیرد.")],
        ["Step 5", bi("Regulatory members implement the guideline in their regions. Implementation dates differ by authority.", "اعضای رگولاتوری راهنما را در مناطق خود اجرا می‌کنند. تاریخ اجرا در هر مرجع متفاوت است.")],
      ],
    },
  },
];

export const pillars: {
  slug: string;
  title: Bi;
  lead: Bi;
  sections: Section[];
}[] = [
  {
    slug: "ctd",
    title: bi("Registration dossier, CTD and eCTD", "پرونده ثبت، CTD و eCTD"),
    lead: bi(
      "How a generic quality dossier is built in CTD Module 3, how eCTD v4.0 is being introduced, and why Module 1 remains a regional Iran FDA document.",
      "نحوه ساخت پرونده کیفیت ژنریک در ماژول 3 CTD، نحوه معرفی eCTD v4.0، و دلیل منطقه‌ای بودن ماژول 1 نزد سازمان غذا و دارو.",
    ),
    sections: [
      {
        id: "module3",
        title: bi("Practical guide to CTD Module 3 for a generic dossier", "راهنمای عملی ماژول 3 CTD برای پرونده ژنریک"),
        lead: bi(
          "Module 3 holds the quality body of the dossier. Module 2.3 (Quality Overall Summary) must tell the same story in shorter form. M4Q(R1) is still the implemented structure; M4Q(R2) reached Step 2b on 14 May 2025 and is not yet the filing format.",
          "ماژول 3 بدنه کیفیت پرونده است. ماژول 2.3 (Quality Overall Summary) باید همان روایت را به‌صورت کوتاه‌تر بیان کند. ساختار لازم‌الاجرا هنوز M4Q(R1) است؛ M4Q(R2) در 14 May 2025 به Step 2b رسیده و هنوز قالب ثبت نیست.",
        ),
        table: {
          cols: [bi("CTD section", "بخش CTD"), bi("What the assessor looks for", "آنچه ارزیاب بررسی می‌کند"), bi("Main ICH tools", "ابزارهای اصلی ICH")],
          rows: [
            ["3.2.S.1", bi("Nomenclature, structure, general properties of the API.", "نام‌گذاری، ساختار و خواص عمومی API."), "Q6A"],
            ["3.2.S.2", bi("Manufacturer, process, controls, process validation and development of the drug substance. DMF, ASMF or CEP is referenced here.", "سازنده، فرایند، کنترل‌ها، Validation فرایند و توسعه ماده مؤثره. DMF، ASMF یا CEP در همین بخش ارجاع می‌شود."), "Q7 · Q11"],
            ["3.2.S.3", bi("Elucidation of structure and impurities, including residual solvents and mutagenic impurities.", "تعیین ساختار و ناخالصی‌ها، شامل حلال‌های باقی‌مانده و ناخالصی‌های جهش‌زا."), "Q3A · Q3C · M7"],
            ["3.2.S.4", bi("Specification, analytical procedures, validation, batch analyses and justification of specification.", "Specification، روش‌های آنالیز، Validation، آنالیز بچ‌ها و توجیه Specification."), "Q6A · Q2(R2) · Q14"],
            ["3.2.S.5", bi("Reference standards or materials.", "استانداردها یا مواد مرجع."), "Q6A"],
            ["3.2.S.6", bi("Container closure of the API.", "سیستم بسته‌بندی ماده مؤثره."), "Q1"],
            ["3.2.S.7", bi("Stability summary, post-approval protocol and data, under the applicable regional stability guideline.", "خلاصه پایداری، پروتکل و داده پس از تأیید، طبق راهنمای پایداری قابل اعمال در منطقه."), "Q1"],
            ["3.2.P.1", bi("Description and composition of the finished product.", "شرح و ترکیب فرآورده نهایی."), "Q8(R2)"],
            ["3.2.P.2", bi("Pharmaceutical development: QTPP, excipient compatibility, comparative dissolution, and the BE or biowaiver justification.", "توسعه دارویی: QTPP، سازگاری Excipient، انحلال مقایسه‌ای، و توجیه BE یا Biowaiver."), "Q8(R2) · M9 · M13A · M13B"],
            ["3.2.P.3", bi("Manufacture, batch formula, process controls and process validation.", "ساخت، فرمول بچ، کنترل‌های فرایند و Validation فرایند."), "Q8 · Q10 · Q13"],
            ["3.2.P.4", bi("Control of excipients, including novel excipients.", "کنترل Excipientها، شامل Excipientهای جدید."), "Q6A"],
            ["3.2.P.5", bi("Finished-product specification, methods, validation, batch analyses, impurities and justification.", "Specification فرآورده نهایی، روش‌ها، Validation، آنالیز بچ‌ها، ناخالصی‌ها و توجیه."), "Q6A · Q3B · Q2(R2)"],
            ["3.2.P.6", bi("Reference standards or materials used in testing the finished product.", "استانداردها یا مواد مرجع مورد استفاده در آزمون فرآورده نهایی."), "M4Q · Q6A"],
            ["3.2.P.7", bi("Container closure system of the finished product.", "سیستم بسته‌بندی فرآورده نهایی."), "Q1 · Q3E (draft)"],
            ["3.2.P.8", bi("Stability of the finished product, including in-use where relevant.", "پایداری فرآورده نهایی، شامل In-use در صورت کاربرد."), "Q1"],
            ["3.2.A / 3.2.R", bi("Appendices (facilities, adventitious agents) and regional information.", "پیوست‌ها (تأسیسات، عوامل نابجا) و اطلاعات منطقه‌ای."), "Q5A(R2)"],
          ],
        },
        links: [{ href: "https://ich.org/guidelines/m4q/", label: bi("ICH M4Q official page", "صفحه رسمی ICH M4Q"), external: true }],
      },
      {
        id: "deficiencies",
        title: bi("Common Module 3 deficiencies", "نواقص رایج ماژول 3"),
        bullets: [
          bi("The QOS in 2.3 does not match the Module 3 tables, batch numbers or specification limits.", "QOS در 2.3 با جدول‌های ماژول 3، شماره بچ‌ها یا حدود Specification هم‌خوان نیست."),
          bi("The biobatch used for BE is not clearly linked to the commercial process and the stability batches.", "بچ BE (Biobatch) به‌روشنی به فرایند تجاری و بچ‌های پایداری پیوند داده نشده است."),
          bi("Comparative dissolution is missing, or f2 is applied when both products already dissolve at least 85% in 15 min.", "انحلال مقایسه‌ای وجود ندارد، یا f2 وقتی به کار رفته که هر دو فرآورده از قبل دست‌کم 85% در 15 min حل شده‌اند."),
          bi("API source documents (DMF letter of access, ASMF letter of access, or CEP) are incomplete or expired.", "مدارک منبع API (نامه دسترسی DMF، نامه دسترسی ASMF یا CEP) ناقص یا منقضی است."),
          bi("Stability does not follow the guideline or climatic-zone condition applicable to the intended market, or omits commitment batches.", "مطالعه پایداری با راهنما یا شرط منطقه اقلیمی قابل اعمال در بازار هدف منطبق نیست، یا بچ‌های Commitment را ندارد."),
          bi("Impurity discussion stops at Q3A/Q3B and does not address residual solvents, elemental impurities, mutagenic impurities or nitrosamines.", "بحث ناخالصی در Q3A/Q3B متوقف می‌شود و حلال باقی‌مانده، ناخالصی عنصری، ناخالصی جهش‌زا یا نیتروزآمین را پوشش نمی‌دهد."),
        ],
      },
      {
        id: "ectd",
        title: bi("eCTD v4.0 transition", "گذار به eCTD v4.0"),
        bullets: [
          bi("ICH M8 (eCTD v4.0) reached Step 4 on 10 December 2015. Regional agencies decide when v4.0 becomes accepted or mandatory.", "ICH M8 (eCTD v4.0) در 10 December 2015 به Step 4 رسید. زمان پذیرش یا الزامی شدن v4.0 را هر آژانس منطقه‌ای تعیین می‌کند."),
          bi("FDA CDER and CBER have accepted new applications in eCTD v4.0 since 16 September 2024. Forward compatibility for applications that started in v3.2.2 has been supported since 16 October 2026.", "FDA از 16 September 2024 پرونده‌های جدید را با eCTD v4.0 می‌پذیرد. Forward compatibility برای پرونده‌هایی که با v3.2.2 آغاز شده‌اند از 16 October 2026 پشتیبانی می‌شود."),
          bi("EMA: optional eCTD v4.0 for new CAP marketing-authorisation applications since 22 December 2025; strongly recommended from January 2027; mandatory use for new CAP applications is planned for Q1 2028. Check the current EMA eSubmission page before filing.", "EMA: استفاده اختیاری از eCTD v4.0 برای درخواست‌های جدید مجوز CAP از 22 December 2025؛ توصیه قوی از January 2027؛ استفاده الزامی برای درخواست‌های جدید CAP برای Q1 2028 برنامه‌ریزی شده است. پیش از ارسال، صفحه جاری eSubmission سازمان EMA بررسی شود."),
          bi("Iran FDA Module 1 and any eCTD gateway rules are regional. Confirm the current format on fda.gov.ir; this site does not invent circular numbers or dates.", "ماژول 1 سازمان غذا و دارو و قواعد درگاه eCTD منطقه‌ای است. قالب جاری در fda.gov.ir تأیید شود؛ این سایت شماره یا تاریخ بخشنامه جعل نمی‌کند."),
        ],
        links: [
          { href: "https://www.fda.gov/drugs/electronic-regulatory-submission-and-review/electronic-common-technical-document-ectd-v40", label: bi("FDA eCTD v4.0", "eCTD v4.0 سازمان FDA"), external: true },
          { href: "https://esubmission.ema.europa.eu/eCTD%20NMV/eCTD.html", label: bi("EMA eCTD", "eCTD سازمان EMA"), external: true },
          { href: "https://ich.org/guidelines-under-development/m4q-r2/", label: bi("ICH M4Q(R2) draft", "پیش‌نویس ICH M4Q(R2)"), external: true },
        ],
      },
      {
        id: "module1",
        title: bi("Module 1 and the Iran FDA", "ماژول 1 و سازمان غذا و دارو"),
        bullets: [
          bi("Module 1 is not harmonised by ICH. Each authority sets its own application form, labelling, GMP certificates and regional annexes.", "ماژول 1 توسط ICH هماهنگ نشده است. هر مرجع فرم درخواست، برچسب، گواهی GMP و پیوست‌های منطقه‌ای خود را تعیین می‌کند."),
          bi("In Iran the Iran FDA sets Module 1. Use the current official notices on fda.gov.ir. PharmaVault does not list unverified circular numbers or dates.", "در ایران، سازمان غذا و دارو ماژول 1 را تعیین می‌کند. از اطلاعیه‌های رسمی جاری در fda.gov.ir استفاده شود. PharmaVault شماره یا تاریخ بخشنامه تأییدنشده درج نمی‌کند."),
        ],
        links: [{ href: "https://www.fda.gov.ir/", label: bi("Iran FDA", "سازمان غذا و دارو"), external: true }],
      },
    ],
  },
  {
    slug: "api",
    title: bi("API and source qualification", "ماده مؤثره و منبع تأمین"),
    lead: bi(
      "How the finished-product applicant qualifies the API source: ICH Q7 and Q11, US DMF, EU ASMF, EDQM CEP and the letter of access.",
      "نحوه احراز منبع API توسط متقاضی فرآورده نهایی: ICH Q7 و Q11، DMF آمریکا، ASMF اروپا، CEP سازمان EDQM و نامه دسترسی.",
    ),
    sections: [
      {
        id: "q7-q11",
        title: bi("Q7 and Q11", "Q7 و Q11"),
        bullets: [
          bi("ICH Q7 is GMP for API manufacture: quality unit, documentation, materials, production, laboratory controls, validation, change control and contract manufacture.", "ICH Q7 اصول GMP ساخت API است: واحد کیفیت، مستندسازی، مواد، تولید، کنترل آزمایشگاه، Validation، کنترل تغییر و ساخت قراردادی."),
          bi("ICH Q11 covers development and manufacture of chemical and biotechnological drug substances, including selection of starting materials and the control strategy.", "ICH Q11 توسعه و ساخت مواد مؤثره شیمیایی و بیوتکنولوژیک را پوشش می‌دهد، شامل انتخاب Starting material و Control strategy."),
          bi("The finished-product dossier must identify every API manufacturer and manufacturing site used for commercial supply.", "پرونده فرآورده نهایی باید هر سازنده و سایت ساخت API مورد استفاده برای تأمین تجاری را مشخص کند."),
        ],
      },
      {
        id: "dmf-asmf-cep",
        title: bi("US DMF, EU ASMF and CEP", "DMF آمریکا، ASMF اروپا و CEP"),
        table: {
          cols: [bi("Route", "مسیر"), bi("What the API holder files", "آنچه دارنده API ارائه می‌کند"), bi("What the applicant needs", "آنچه متقاضی لازم دارد")],
          rows: [
            [bi("US DMF", "DMF آمریکا"), bi("A Drug Master File with a closed part held by FDA and an open part that may be shared.", "یک Drug Master File با بخش بسته نزد FDA و بخش باز که ممکن است به اشتراک گذاشته شود."), bi("A letter of authorisation that allows FDA to review the DMF in support of the application.", "نامه مجوز که به FDA اجازه بررسی DMF در پشتیبانی از پرونده را می‌دهد.")],
            [bi("EU ASMF", "ASMF اروپا"), bi("Active Substance Master File: Applicant’s Part (open) and Restricted Part (closed, sent to the authority).", "Active Substance Master File: بخش Applicant (باز) و بخش Restricted (بسته، ارسال به مرجع)."), bi("The Applicant’s Part in the dossier, plus a Letter of Access for the Restricted Part.", "بخش Applicant در پرونده، به‌علاوه Letter of Access برای بخش Restricted.")],
            [bi("CEP (EDQM)", "CEP (EDQM)"), bi("A Certificate of Suitability showing that the Ph. Eur. monograph controls the API, including impurities.", "گواهی انطباق که نشان می‌دهد مونوگراف Ph. Eur. ماده مؤثره، از جمله ناخالصی‌ها، را کنترل می‌کند."), bi("A valid CEP, its annexes, and confirmation that the finished-product manufacturer uses that CEP holder.", "CEP معتبر، پیوست‌های آن، و تأیید اینکه سازنده فرآورده نهایی از همان دارنده CEP استفاده می‌کند.")],
          ],
        },
        bullets: [
          bi("A CEP does not replace the need for API specification, batch data and stability in the finished-product dossier where the authority still asks for them.", "CEP جایگزین نیاز به Specification ماده مؤثره، داده بچ و پایداری در پرونده فرآورده نهایی نمی‌شود، اگر مرجع همچنان آن‌ها را بخواهد."),
          bi("Letter of Access (LoA) must name the finished-product applicant, the product and the ASMF or DMF. An outdated LoA is a common filing deficiency.", "Letter of Access (LoA) باید نام متقاضی فرآورده نهایی، فرآورده و ASMF یا DMF را ذکر کند. LoA قدیمی از نواقص رایج ثبت است."),
        ],
      },
    ],
  },
  {
    slug: "development",
    title: bi("Development, specifications and the quality system", "توسعه، مشخصات و نظام کیفیت"),
    lead: bi(
      "ICH Q8(R2), Q6A/Q6B and Q13, with links to Q9(R1) and Q10 on the QA pages rather than repeating those tables.",
      "ICH Q8(R2)، Q6A/Q6B و Q13، همراه با پیوند به Q9(R1) و Q10 در صفحات QA به‌جای تکرار آن جدول‌ها.",
    ),
    sections: [
      {
        id: "q8",
        title: bi("Pharmaceutical development (ICH Q8(R2))", "توسعه دارویی (ICH Q8(R2))"),
        cards: [
          { k: "QTPP", v: bi("Quality Target Product Profile: the prospective summary of quality characteristics that the product should have to ensure the intended safety and efficacy.", "Quality Target Product Profile: خلاصه آینده‌نگر ویژگی‌های کیفیتی که فرآورده باید داشته باشد تا ایمنی و اثربخشی مورد نظر تأمین شود.") },
          { k: "CQA", v: bi("Critical Quality Attribute: a physical, chemical, biological or microbiological property that must stay within a limit to ensure product quality.", "Critical Quality Attribute: ویژگی فیزیکی، شیمیایی، بیولوژیک یا میکروبی که برای تضمین کیفیت باید در محدوده بماند.") },
          { k: "Design space", v: bi("The multidimensional combination of input variables and process parameters that has been shown to assure quality. Movement inside an approved design space is not a regulatory change.", "ترکیب چندبعدی متغیرهای ورودی و پارامترهای فرایند که تضمین کیفیت را نشان داده است. جابه‌جایی داخل Design space تأییدشده تغییر رگولاتوری محسوب نمی‌شود.") },
          { k: "Control strategy", v: bi("The planned set of controls, derived from product and process understanding, that assures process performance and product quality.", "مجموعه برنامه‌ریزی‌شده کنترل‌ها، برگرفته از شناخت محصول و فرایند، که عملکرد فرایند و کیفیت محصول را تضمین می‌کند.") },
        ],
      },
      {
        id: "q6",
        title: bi("Specifications (Q6A and Q6B)", "مشخصات (Q6A و Q6B)"),
        bullets: [
          bi("Q6A covers chemical substances and products: universal tests, specific tests and decision trees for impurities, dissolution, particle size and related attributes.", "Q6A مواد و فرآورده‌های شیمیایی را پوشش می‌دهد: آزمون‌های عمومی، آزمون‌های اختصاصی و درخت‌های تصمیم برای ناخالصی، انحلال، اندازه ذره و ویژگی‌های مرتبط."),
          bi("Q6B covers biotechnological and biological products, where potency, purity and molecular variants often need product-specific methods.", "Q6B فرآورده‌های بیوتکنولوژیک و بیولوژیک را پوشش می‌دهد؛ در این فرآورده‌ها Potency، خلوص و واریانت‌های مولکولی اغلب به روش اختصاصی نیاز دارند."),
          bi("ICH is revising Q6A and Q6B together as Q6(R1). As of December 2026 that revision is still in development; Q6A and Q6B remain the implemented texts.", "ICH در حال بازنگری هم‌زمان Q6A و Q6B به‌صورت Q6(R1) است. تا December 2026 این بازنگری هنوز در حال توسعه است؛ متن لازم‌الاجرا همان Q6A و Q6B است."),
        ],
      },
      {
        id: "q13",
        title: bi("Continuous manufacturing (ICH Q13)", "تولید پیوسته (ICH Q13)"),
        bullets: [
          bi("Q13 (Step 4, 16 November 2022) describes scientific and regulatory considerations for continuous manufacturing of drug substances and drug products, including batch definition, control strategy and process dynamics.", "Q13 (Step 4، 16 November 2022) ملاحظات علمی و رگولاتوری تولید پیوسته مواد مؤثره و فرآورده‌ها را شرح می‌دهد، شامل تعریف بچ، Control strategy و دینامیک فرایند."),
          bi("ICH Q1 also points to Q13 when primary stability batches come from a continuous process.", "ICH Q1 نیز وقتی بچ‌های پایداری اصلی از فرایند پیوسته می‌آیند به Q13 ارجاع می‌دهد."),
        ],
      },
      {
        id: "qa-links",
        title: bi("Quality risk management and the PQS", "مدیریت ریسک کیفیت و PQS"),
        lead: bi(
          "Q9(R1) and Q10 are explained on the QA page. Use those sections for tools, formality and the four PQS elements.",
          "Q9(R1) و Q10 در صفحه QA توضیح داده شده‌اند. برای ابزارها، Formality و چهار رکن PQS از همان بخش‌ها استفاده شود.",
        ),
        links: [
          { href: "qa#qrm", label: bi("QA: quality risk management (Q9(R1))", "QA: مدیریت ریسک کیفیت (Q9(R1))") },
          { href: "qa#pqs", label: bi("QA: pharmaceutical quality system (Q10)", "QA: سیستم کیفیت دارویی (Q10)") },
        ],
      },
    ],
  },
  {
    slug: "stability",
    title: bi("Stability: comprehensive ICH Q1 (2026) guide", "پایداری: راهنمای جامع ICH Q1 (2026)"),
    lead: bi(
      "ICH Q1, Stability Testing of Drug Substances and Drug Products, was adopted at Step 4 on 17 November 2026 (26 Aban 1405) and consolidates Q1A–Q1F and Q5C. Regional implementation (Step 5) has its own dates: in the EU, CHMP adopted the final text on 10 December 2026, with effect from 10 June 2027. Until regional implementation takes effect, follow the applicable existing requirements, including in Iran.",
      "ICH Q1 با عنوان Stability Testing of Drug Substances and Drug Products در 17 November 2026، برابر با 26 آبان 1405، در Step 4 پذیرفته شد و راهنماهای Q1A تا Q1F و Q5C را در یک سند ادغام می‌کند. اجرای منطقه‌ای (Step 5) تاریخ مستقل دارد: در اتحادیه اروپا، CHMP متن نهایی را در 10 December 2026 پذیرفت و تاریخ اجرا 10 June 2027 است. تا لازم‌الاجرا شدن راهنما در هر منطقه، از جمله ایران، الزامات جاری همان منطقه ملاک است.",
    ),
    sections: [
      {
        id: "scope",
        title: bi("Consolidation and expanded scope", "ادغام و دامنه گسترش‌یافته"),
        bullets: [
          bi("One guideline now covers synthetic chemical entities and biologicals, including vaccines, drug-device combination products and ATMPs, with Annex 3 for ATMP stability.", "یک راهنما اکنون مواد شیمیایی سنتزی و بیولوژیک‌ها را پوشش می‌دهد، شامل واکسن‌ها، فرآورده‌های ترکیبی دارو-وسیله و ATMPها، با پیوست 3 برای پایداری ATMP."),
          bi("The scope includes original products, new dosage forms, abbreviated or abridged submissions such as generics and biosimilars, master files where applicable, and post-approval changes.", "دامنه شامل فرآورده‌های اصلی، اشکال دارویی جدید، پرونده‌های abbreviated یا abridged مانند ژنریک و بیوسیمیلار، Master file در صورت کاربرد، و تغییرات پس از تأیید است."),
          bi("Official text: ICH Q1 Step 4 guideline adopted on 17 November 2026.", "متن رسمی: راهنمای Step 4 ICH Q1 که در 17 November 2026 پذیرفته شد."),
        ],
        links: [
          { href: "https://ich.org/guidelines/q1-stability-testing-of-drug-substances-and-drug-products/", label: bi("ICH Q1 official page", "صفحه رسمی ICH Q1"), external: true },
          { href: "https://www.ema.europa.eu/en/documents/scientific-guideline/ich-q1-guideline-stability-testing-drug-substances-drug-products-step-5_en.pdf", label: bi("EMA Q1 Step 5: EU implementation dates", "راهنمای Step 5 سازمان EMA و تاریخ اجرای اتحادیه اروپا"), external: true },
          { href: "qa/qc-022", label: bi("SOP QC-022: conduct of stability studies", "SOP QC-022: انجام مطالعات پایداری") },
        ],
      },
      {
        id: "stress",
        title: bi("Stress studies and forced degradation", "مطالعات تنش و Forced degradation"),
        bullets: [
          bi("Development stress studies identify likely degradation pathways and show that the analytical procedures are stability-indicating.", "مطالعات تنش در مرحله توسعه مسیرهای محتمل تخریب را شناسایی می‌کنند و نشان می‌دهند روش‌های آنالیز Stability-indicating هستند."),
          bi("For a drug substance, forced degradation typically covers heat, humidity (for example 75% RH or higher where appropriate), oxidation, photodegradation and hydrolysis across a pH range.", "برای ماده مؤثره، Forced degradation معمولاً حرارت، رطوبت (برای نمونه 75% RH یا بالاتر در صورت تناسب)، اکسیداسیون، تخریب نوری و هیدرولیز در محدوده pH را پوشش می‌دهد."),
          bi("For a drug product, temperature, humidity and light are the usual stresses; dosage-form-specific stresses may be added.", "برای فرآورده دارویی، دما، رطوبت و نور تنش‌های معمول‌اند؛ تنش‌های اختصاصی شکل دارویی ممکن است افزوده شود."),
        ],
      },
      {
        id: "table1",
        title: bi("Minimum data at submission (ICH Q1 Tables 1 and 2)", "حداقل داده هنگام ثبت (جدول‌های 1 و 2 ICH Q1)"),
        table: {
          cols: [bi("Submission type", "نوع پرونده"), bi("Batches", "بچ‌ها"), bi("Long-term", "بلندمدت"), bi("Accelerated", "تسریع‌شده")],
          rows: [
            [bi("New synthetic drug substance or product (new drug submission)", "ماده یا فرآورده شیمیایی جدید (پرونده داروی جدید)"), "3 primary", "12 months", "6 months"],
            [bi("Existing synthetic substance or product (abbreviated / abridged / generic)", "ماده یا فرآورده شیمیایی موجود (abbreviated / abridged / ژنریک)"), "3 primary", "6 months", "6 months"],
            [bi("Biological drug substance or product", "ماده یا فرآورده بیولوژیک"), "3 primary", bi("Through the proposed shelf life or re-test period", "تا پایان عمر قفسه‌ای یا دوره Retest پیشنهادی"), "6 months"],
          ],
        },
        bullets: [
          bi("A primary batch may be a production batch but does not have to be. When primary batches are not production batches, Q1 asks for confirmatory long-term data on production batches as described in the guideline.", "بچ اصلی (Primary) می‌تواند بچ تولید باشد اما الزاماً چنین نیست. وقتی بچ‌های اصلی بچ تولید نیستند، Q1 داده تأییدی بلندمدت روی بچ‌های تولید را طبق متن راهنما می‌خواهد."),
          bi("For abbreviated submissions, regional rules may justify fewer than 3 batches. Additional long-term data may still be requested during review.", "برای پرونده‌های abbreviated، قواعد منطقه‌ای ممکن است کمتر از 3 بچ را توجیه کنند. داده بلندمدت بیشتر ممکن است هنگام بررسی درخواست شود."),
          bi("For biologicals it is strongly recommended to include 6 months of accelerated data in the submission package.", "برای بیولوژیک‌ها اکیداً توصیه می‌شود 6 ماه داده تسریع‌شده در بسته ثبت گنجانده شود."),
        ],
      },
      {
        id: "table4",
        title: bi("Climatic zones and storage conditions (ICH Q1 Table 4)", "مناطق اقلیمی و شرایط نگهداری (جدول 4 ICH Q1)"),
        table: {
          cols: [bi("Zone", "منطقه"), bi("Long-term", "بلندمدت"), bi("Intermediate", "میانی"), bi("Accelerated", "تسریع‌شده")],
          rows: [
            ["I and II", "25 °C ± 2 °C / 60% RH ± 5% RH", "30 °C ± 2 °C / 65% RH ± 5% RH or 30 °C ± 2 °C / 75% RH ± 5% RH", "40 °C ± 2 °C / 75% RH ± 5% RH"],
            ["I and II (alternative)", "30 °C ± 2 °C / 65% RH ± 5% RH or 30 °C ± 2 °C / 75% RH ± 5% RH", bi("Not applicable", "کاربرد ندارد"), "40 °C ± 2 °C / 75% RH ± 5% RH"],
            ["III", "30 °C ± 2 °C / 35% RH ± 5% RH or 30 °C ± 2 °C / 65% RH ± 5% RH or 30 °C ± 2 °C / 75% RH ± 5% RH", bi("Not applicable", "کاربرد ندارد"), "40 °C ± 2 °C / 75% RH ± 5% RH"],
            ["IVa", "30 °C ± 2 °C / 65% RH ± 5% RH or 30 °C ± 2 °C / 75% RH ± 5% RH", bi("Not applicable", "کاربرد ندارد"), "40 °C ± 2 °C / 75% RH ± 5% RH"],
            ["IVb", "30 °C ± 2 °C / 75% RH ± 5% RH", bi("Not applicable", "کاربرد ندارد"), "40 °C ± 2 °C / 75% RH ± 5% RH"],
          ],
        },
        bullets: [
          bi("30 °C ± 2 °C / 75% RH ± 5% RH is the long-term condition for Zone IVb and an accepted option for Zones III and IVa. It may also be used as a more severe long-term condition covering all climatic zones, and it is consistent with the long-term options already used in SOP QC-022.", "شرایط 30 °C ± 2 °C / 75% RH ± 5% RH شرط بلندمدت منطقه IVb و گزینه پذیرفته برای مناطق III و IVa است. همچنین می‌تواند به‌عنوان شرط بلندمدت شدیدتر پوشش‌دهنده همه مناطق اقلیمی به کار رود و با گزینه‌های بلندمدت SOP QC-022 سازگار است."),
          bi("If long-term storage is 25 °C / 60% RH and a significant change occurs under accelerated conditions, intermediate testing is required for synthetics. If the long-term condition is already 30 °C / 65% RH or 30 °C / 75% RH, no intermediate condition is defined.", "اگر نگهداری بلندمدت 25 °C / 60% RH باشد و در شرایط تسریع‌شده تغییر قابل توجه رخ دهد، برای مواد شیمیایی آزمون میانی لازم است. اگر شرط بلندمدت از قبل 30 °C / 65% RH یا 30 °C / 75% RH باشد، شرط میانی تعریف نشده است."),
          bi("Impermeable containers may be studied at any humidity. Semi-permeable containers need a water-loss assessment.", "ظروف نفوذناپذیر را می‌توان در هر رطوبتی مطالعه کرد. ظروف نیمه‌تراوا به ارزیابی از دست رفتن آب نیاز دارند."),
        ],
      },
      {
        id: "other-storage",
        title: bi("Refrigerated, frozen, photostability and in-use", "یخچالی، منجمد، Photostability و In-use"),
        table: {
          cols: [bi("Case", "حالت"), bi("Condition", "شرایط")],
          rows: [
            [bi("Refrigerated long-term", "بلندمدت یخچالی"), "5 °C ± 3 °C"],
            [bi("Refrigerated accelerated", "تسریع‌شده یخچالی"), "25 °C ± 2 °C / 60% RH ± 5% RH"],
            [bi("Frozen long-term", "بلندمدت منجمد"), bi("The labelled frozen condition, for example −20 °C or below, with a justified range", "شرط منجمد برچسب، برای نمونه −20 °C یا پایین‌تر، با محدوده توجیه‌شده")],
            [bi("Frozen excursions", "خروج از شرایط منجمد"), bi("Accelerated or stress testing such as 5 °C ± 3 °C or 25 °C ± 2 °C, as justified", "آزمون تسریع‌شده یا تنش مانند 5 °C ± 3 °C یا 25 °C ± 2 °C، با توجیه")],
          ],
        },
        bullets: [
          bi("Photostability in Q1 separates forced photodegradation from confirmatory studies. Confirmatory work is done when a photodegradation risk is identified, usually on one representative batch, with dark controls where used.", "Photostability در Q1 تخریب نوری Forced را از مطالعات Confirmatory جدا می‌کند. کار Confirmatory وقتی انجام می‌شود که ریسک تخریب نوری شناسایی شده باشد، معمولاً روی یک بچ نماینده، و در صورت استفاده همراه با شاهد تاریکی."),
          bi("In-use stability supports the period after first opening or reconstitution. Short-term storage covers labelled conditions outside long-term storage, including some shipment cases.", "پایداری In-use دوره پس از نخستین باز شدن یا بازسازی را پشتیبانی می‌کند. نگهداری کوتاه‌مدت شرایط برچسب خارج از نگهداری بلندمدت، از جمله برخی موارد حمل، را پوشش می‌دهد."),
        ],
      },
      {
        id: "designs",
        title: bi("Evaluation, extrapolation and reduced designs", "ارزیابی، برون‌یابی و طرح‌های کاهش‌یافته"),
        bullets: [
          bi("Annex 2 covers stability modelling and the decision tree for extrapolation of synthetic chemical entities. Annex 1 covers bracketing, matrixing and other reduced protocol designs.", "پیوست 2 مدل‌سازی پایداری و درخت تصمیم برون‌یابی مواد شیمیایی سنتزی را پوشش می‌دهد. پیوست 1 طرح‌های Bracketing، Matrixing و دیگر پروتکل‌های کاهش‌یافته را پوشش می‌دهد."),
          bi("A reduced design must still support the proposed shelf life for every strength, fill and container that the submission claims.", "طرح کاهش‌یافته همچنان باید عمر قفسه‌ای پیشنهادی را برای هر قدرت، حجم پرکنی و ظرف مورد ادعا پشتیبانی کند."),
          bi("Labelling statements and excursion advice are in Section 14 of Q1. Ongoing and commitment stability continue after approval (Section 15).", "عبارات برچسب و توصیه مربوط به خروج از شرایط در بخش 14 راهنمای Q1 آمده است. پایداری مستمر و Commitment پس از تأیید ادامه می‌یابد (بخش 15)."),
        ],
      },
      {
        id: "compare",
        title: bi("Old Q1A(R2) compared with ICH Q1 (2026)", "مقایسه Q1A(R2) پیشین با ICH Q1 (2026)"),
        table: {
          cols: [bi("Topic", "موضوع"), bi("Q1A(R2) and related texts", "Q1A(R2) و متون مرتبط"), bi("ICH Q1 (2026)", "ICH Q1 (2026)")],
          rows: [
            [bi("Document set", "مجموعه اسناد"), bi("Q1A–Q1F plus Q5C for biologicals", "Q1A تا Q1F به‌علاوه Q5C برای بیولوژیک‌ها"), bi("One consolidated Q1 guideline", "یک راهنمای یکپارچه Q1")],
            [bi("Scope", "دامنه"), bi("Mainly new chemical entities; Q5C for biotech", "عمدتاً مواد شیمیایی جدید؛ Q5C برای بیوتک"), bi("Synthetics, biologicals, vaccines, combinations, ATMPs, generics and biosimilars", "مواد شیمیایی، بیولوژیک‌ها، واکسن‌ها، ترکیب‌ها، ATMP، ژنریک و بیوسیمیلار")],
            [bi("Generic filing data", "داده ثبت ژنریک"), bi("Often read as 12 months long-term", "اغلب به‌صورت 12 ماه بلندمدت خوانده می‌شد"), bi("Table 1: 6 months long-term + 6 months accelerated on 3 primary batches", "جدول 1: 6 ماه بلندمدت + 6 ماه تسریع‌شده روی 3 بچ اصلی")],
            [bi("Zone IVb / 30 °C / 75% RH", "منطقه IVb / 30 °C / 75% RH"), bi("WHO condition, not a Q1A long-term option for Zones I/II", "شرط WHO، نه گزینه بلندمدت Q1A برای مناطق I/II"), bi("Table 4 long-term option, including a more severe condition covering all zones", "گزینه بلندمدت جدول 4، شامل شرط شدیدتر پوشش‌دهنده همه مناطق")],
            [bi("Photostability", "Photostability"), "Q1B", bi("Q1 Section 8: forced versus confirmatory", "بخش 8 Q1: Forced در برابر Confirmatory")],
            [bi("Evaluation", "ارزیابی"), "Q1E", bi("Section 13 and Annex 2 modelling", "بخش 13 و مدل‌سازی پیوست 2")],
            [bi("Reduced designs", "طرح‌های کاهش‌یافته"), "Q1D", bi("Annex 1", "پیوست 1")],
          ],
        },
      },
    ],
  },
  {
    slug: "impurities",
    title: bi("Impurities, nitrosamines and extractables & leachables", "ناخالصی‌ها، نیتروزآمین‌ها و E&L"),
    lead: bi(
      "A 2026 regulatory update on nitrosamines, a short Q3E overview, and links to the QC pages that already hold Q3A, Q3B, Q3C, Q3D and M7 tables.",
      "به‌روزرسانی رگولاتوری 2026 درباره نیتروزآمین‌ها، مرور کوتاه Q3E، و پیوند به صفحات QC که جدول‌های Q3A، Q3B، Q3C، Q3D و M7 را دارند.",
    ),
    sections: [
      {
        id: "nitro-2026",
        title: bi("Nitrosamines: 2026 regulatory update", "نیتروزآمین‌ها: به‌روزرسانی رگولاتوری 2026"),
        bullets: [
          bi("EMA Q&A (EMA/409815/2020, Rev. 24): the EMA page was last updated on 5 November 2026 after CHMP agreement in November 2026. Changes include full less-than-lifetime (LTL) application for treatments shorter than 10 years (Q&A 24), CAPA timelines extended from 3 to 7 years under the stated conditions (Q&A 22), a new risk factor for parenteral products in polymer bags (Q&A 4), and updated limits for excipient-derived nitrosamines (Q&A 10).", "پرسش و پاسخ EMA (EMA/409815/2020، بازنگری 24): صفحه EMA در 5 November 2026 پس از توافق CHMP در November 2026 به‌روز شد. تغییرات شامل اعمال کامل Less-than-lifetime (LTL) برای درمان‌های کوتاه‌تر از 10 سال (پرسش 24)، تمدید زمان CAPA از 3 به 7 سال با شرایط ذکرشده (پرسش 22)، عامل خطر جدید برای فرآورده‌های تزریقی در کیسه‌های پلیمری (پرسش 4)، و حدود به‌روزشده نیتروزآمین‌های مشتق از Excipient (پرسش 10) است."),
          bi("EMA Appendix 1 (acceptable intakes) was last updated on 13 October 2026 (Rev. 14).", "پیوست 1 سازمان EMA (Acceptable intakeها) آخرین بار در 13 October 2026 به‌روز شد (بازنگری 14)."),
          bi("CPCA remains the structure-based route for assigning an AI to a nitrosamine without a compound-specific value. An Enhanced Ames Test (EAT) is used in the current EMA framework when bacterial mutagenicity needs a more sensitive protocol.", "CPCA همچنان مسیر مبتنی بر ساختار برای تعیین AI نیتروزآمینی است که مقدار اختصاصی ندارد. در چارچوب جاری EMA، وقتی جهش‌زایی باکتریایی به پروتکل حساس‌تری نیاز دارد از Enhanced Ames Test (EAT) استفاده می‌شود."),
          bi("FDA Control of Nitrosamine Impurities in Human Drugs, Revision 2, September 2024, remains the FDA control guidance. On 24 September 2026 CDER published Application of Less-Than-Lifetime Adjustment to Nitrosamine Impurities, allowing LTL factors on recommended lifetime AI limits.", "راهنمای FDA با عنوان Control of Nitrosamine Impurities in Human Drugs، بازنگری 2، September 2024، همچنان راهنمای کنترل FDA است. در 24 September 2026 مرکز CDER سند Application of Less-Than-Lifetime Adjustment to Nitrosamine Impurities را منتشر کرد و اعمال ضرایب LTL روی حدود AI مادام‌العمر توصیه‌شده را مجاز دانست."),
          bi("The ICH M7 Nitrosamines Addendum is still in development. Until it reaches Step 4, regional EMA and FDA texts remain the operational sources.", "پیوست نیتروزآمین ICH M7 هنوز در حال توسعه است. تا رسیدن به Step 4، متون منطقه‌ای EMA و FDA منابع عملیاتی باقی می‌مانند."),
        ],
        links: [
          { href: "https://www.ema.europa.eu/en/human-regulatory-overview/post-authorisation/referral-procedures-human-medicines/nitrosamine-impurities/nitrosamine-impurities-guidance-marketing-authorisation-holders", label: bi("EMA nitrosamine Q&A", "پرسش و پاسخ نیتروزآمین EMA"), external: true },
          { href: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/control-nitrosamine-impurities-human-drugs", label: bi("FDA nitrosamine guidance", "راهنمای نیتروزآمین FDA"), external: true },
          { href: "qc/impurities#nitro", label: bi("QC: nitrosamine limits used on this site", "QC: حدود نیتروزآمین مورد استفاده در این سایت") },
        ],
      },
      {
        id: "q3e",
        title: bi("ICH Q3E: extractables and leachables", "ICH Q3E: مواد استخراج‌شونده و نشت‌کننده"),
        bullets: [
          bi("Q3E, Guideline for Extractables and Leachables, reached Step 2b on 1 August 2025. It is still a draft. This page does not give a completion date.", "Q3E با عنوان Guideline for Extractables and Leachables در 1 August 2025 به Step 2b رسید. هنوز پیش‌نویس است. این صفحه تاریخ اتمام ذکر نمی‌کند."),
          bi("Leachables migrate into the product under manufacturing or labelled storage. Extractables are generated in laboratory extraction studies and are potential leachables.", "Leachables در شرایط ساخت یا نگهداری برچسب وارد فرآورده می‌شوند. Extractables در مطالعات استخراج آزمایشگاهی ایجاد می‌شوند و Leachable بالقوه‌اند."),
          bi("The draft extends the ICH impurity framework (Q3A, Q3B, Q3C, Q3D, M7) to packaging, manufacturing components and delivery devices, using Q9 risk management.", "پیش‌نویس چارچوب ناخالصی ICH (Q3A، Q3B، Q3C، Q3D، M7) را با مدیریت ریسک Q9 به بسته‌بندی، اجزای ساخت و وسایل Delivery گسترش می‌دهد."),
        ],
        links: [{ href: "https://ich.org/guidelines-under-development/q3e/", label: bi("ICH Q3E draft page", "صفحه پیش‌نویس ICH Q3E"), external: true }],
      },
      {
        id: "qc-links",
        title: bi("Existing impurity tables on the QC page", "جدول‌های ناخالصی موجود در صفحه QC"),
        links: [
          { href: "qc/impurities#imp", label: bi("Q3A / Q3B thresholds", "آستانه‌های Q3A / Q3B") },
          { href: "qc/impurities#solvents", label: bi("Q3C residual solvents", "حلال‌های باقی‌مانده Q3C") },
          { href: "qc/impurities#elements", label: bi("Q3D elemental impurities", "ناخالصی‌های عنصری Q3D") },
          { href: "qc/impurities#m7", label: bi("M7 mutagenic impurities", "ناخالصی‌های جهش‌زای M7") },
        ],
      },
    ],
  },
  {
    slug: "methods",
    title: bi("Analytical methods and bioequivalence", "روش‌های آنالیز و هم‌ارزی زیستی"),
    lead: bi(
      "Q2(R2) and Q14 for the analytical lifecycle, and the M9 / M10 / M13 bioequivalence series, with links to the QC page, the Validation handbook and the BE calculator page.",
      "Q2(R2) و Q14 برای چرخه عمر آنالیز، و سری Bioequivalence شامل M9 / M10 / M13، همراه با پیوند به صفحه QC، هندبوک Validation و صفحه ماشین‌حساب BE.",
    ),
    sections: [
      {
        id: "q2-q14",
        title: bi("Analytical lifecycle (Q2(R2) and Q14)", "چرخه عمر آنالیز (Q2(R2) و Q14)"),
        bullets: [
          bi("Q14 (Step 4, 1 November 2023) covers analytical procedure development, including an enhanced approach based on an analytical target profile.", "Q14 (Step 4، 1 November 2023) توسعه روش آنالیز را پوشش می‌دهد، شامل رویکرد Enhanced بر پایه Analytical target profile."),
          bi("Q2(R2) (Step 4, 1 November 2023) covers validation of analytical procedures across the lifecycle, not only a one-time validation exercise.", "Q2(R2) (Step 4، 1 November 2023) Validation روش‌های آنالیز را در سراسر چرخه عمر پوشش می‌دهد، نه فقط یک Validation یک‌باره."),
          bi("The QC page holds the validation matrix. The free Validation handbook gives the laboratory procedure.", "صفحه QC ماتریس Validation را دارد. هندبوک رایگان Validation روش آزمایشگاهی را ارائه می‌دهد."),
        ],
        links: [
          { href: "qc/analytical-methods#validation", label: bi("QC: validation matrix", "QC: ماتریس Validation") },
          { href: "free-handbooks/validation", label: bi("Validation handbook", "هندبوک Validation") },
        ],
      },
      {
        id: "be-series",
        title: bi("Bioequivalence guidelines", "راهنماهای Bioequivalence"),
        table: {
          cols: [bi("Code", "کد"), bi("Role", "نقش"), bi("Status", "وضعیت")],
          rows: [
            ["M13A", bi("BE study design and analysis for IR solid oral dosage forms", "طراحی و تحلیل مطالعه BE برای اشکال جامد خوراکی IR"), "Step 4, 23 July 2024"],
            ["M13B", bi("Additional-strength biowaivers, including high-risk and non-high-risk products, bracketing and FDCs", "Biowaiver قدرت‌های اضافی، شامل فرآورده‌های High-risk و Non-high-risk، Bracketing و FDC"), bi("Step 4: final PDF dated 4 August 2026; ICH overview lists 23 July 2026", "Step 4: تاریخ PDF نهایی 4 August 2026؛ تاریخ درج‌شده در صفحه ICH برابر با 23 July 2026 است")],
            ["M13C", bi("Highly variable drugs, NTI drugs and complex designs", "داروهای با تغییرپذیری بالا، NTI و طرح‌های پیچیده"), bi("In development", "در حال توسعه")],
            ["M9", bi("BCS-based biowaivers", "Biowaiver بر پایه BCS"), "Step 4, 20 November 2019"],
            ["M10", bi("Bioanalytical method validation and study sample analysis", "Validation روش Bioanalytical و آنالیز نمونه‌های مطالعه"), "Step 4, 24 May 2022"],
          ],
        },
        links: [
          { href: "regulatory/bioequivalence", label: bi("Bioequivalence page and calculators", "صفحه Bioequivalence و ماشین‌حساب‌ها") },
          { href: "https://ich.org/guidelines/m13b/", label: bi("ICH M13B official page", "صفحه رسمی ICH M13B"), external: true },
          { href: "https://ich.org/wp-content/uploads/2026/10/ICH_M13B-Final-Guideline_2026_0717.pdf", label: bi("ICH M13B final guideline (PDF)", "متن نهایی راهنمای ICH M13B (PDF)"), external: true },
        ],
      },
    ],
  },
  {
    slug: "lifecycle",
    title: bi("Lifecycle, post-approval changes and biologicals", "چرخه عمر، تغییرات پس از تأیید و بیولوژیک‌ها"),
    lead: bi(
      "ICH Q12 tools, a short map of EU and US variation routes, and the biologics guidelines that sit beside Q1.",
      "ابزارهای ICH Q12، نقشه کوتاه مسیرهای تغییر در اتحادیه اروپا و آمریکا، و راهنماهای بیولوژیک که کنار Q1 قرار می‌گیرند.",
    ),
    sections: [
      {
        id: "q12",
        title: bi("ICH Q12", "ICH Q12"),
        cards: [
          { k: "Established conditions", v: bi("The elements of the registered dossier that are necessary to assure product quality. Changing them needs a regulatory submission.", "عناصری از پرونده ثبت‌شده که برای تضمین کیفیت لازم‌اند. تغییر آن‌ها به ارسال رگولاتوری نیاز دارد.") },
          { k: "PACMP", v: bi("Post-Approval Change Management Protocol: a prospectively agreed protocol that can lower the reporting category of a future change.", "Post-Approval Change Management Protocol: پروتکل از پیش توافق‌شده که می‌تواند رده گزارش یک تغییر آینده را کاهش دهد.") },
          { k: "PLCM", v: bi("Product Lifecycle Management document: a summary of established conditions, PACMPs and commitments used after approval.", "سند Product Lifecycle Management: خلاصه Established conditions، PACMPها و تعهدات پس از تأیید.") },
        ],
      },
      {
        id: "variations",
        title: bi("EU and US change frameworks", "چارچوب تغییر در اتحادیه اروپا و آمریکا"),
        bullets: [
          bi("EU variations follow Commission Regulation (EC) No 1234/2008 and the variations classification guideline (Type IA, IB and II).", "تغییرات اتحادیه اروپا از Regulation (EC) No 1234/2008 و راهنمای طبقه‌بندی تغییرات (Type IA، IB و II) پیروی می‌کنند."),
          bi("US post-approval changes for NDAs and ANDAs follow 21 CFR 314.70 and FDA’s SUPAC and related guidances (annual report, CBE-0, CBE-30, PAS).", "تغییرات پس از تأیید NDA و ANDA در آمریکا از 21 CFR 314.70 و راهنماهای SUPAC و مرتبط FDA پیروی می‌کنند (Annual report، CBE-0، CBE-30، PAS)."),
          bi("The site change-control SOP and the QA change section describe how the quality system classifies a change before it is filed.", "SOP کنترل تغییر سایت و بخش تغییر در QA نحوه طبقه‌بندی تغییر در سیستم کیفیت پیش از ارسال را شرح می‌دهند."),
        ],
        links: [
          { href: "qa#change", label: bi("QA: change control", "QA: کنترل تغییر") },
          { href: "qa/qa-005", label: bi("SOP QA-005: change control", "SOP QA-005: کنترل تغییرات") },
        ],
      },
      {
        id: "biologics",
        title: bi("Biologicals and biosimilars", "بیولوژیک‌ها و بیوسیمیلارها"),
        bullets: [
          bi("Q5A(R2) (Step 4, 1 November 2023) covers viral safety evaluation of biotechnology products derived from human or animal cell lines.", "Q5A(R2) (Step 4، 1 November 2023) ارزیابی ایمنی ویروسی فرآورده‌های بیوتکنولوژی مشتق از رده‌های سلولی انسانی یا حیوانی را پوشش می‌دهد."),
          bi("Q5C stability principles are now inside ICH Q1 (2026), including Table 2 filing data covering the proposed shelf life.", "اصول پایداری Q5C اکنون داخل ICH Q1 (2026) است، شامل داده ثبت جدول 2 که عمر قفسه‌ای پیشنهادی را پوشش می‌دهد."),
          bi("Q5E remains the comparability guideline after manufacturing changes. Q6B remains the specification guideline for biologicals until Q6(R1) is adopted.", "Q5E همچنان راهنمای Comparability پس از تغییرات ساخت است. Q6B تا پذیرش Q6(R1) راهنمای Specification بیولوژیک‌ها باقی می‌ماند."),
          bi("Biosimilar pathways are regional. This page does not replace EMA, FDA or Iran FDA biosimilar requirements.", "مسیرهای بیوسیمیلار منطقه‌ای هستند. این صفحه جایگزین الزامات بیوسیمیلار EMA، FDA یا سازمان غذا و دارو نیست."),
        ],
      },
    ],
  },
];

export const officialSources: { label: string; url: string; note: Bi }[] = [
  { label: "ICH Q1 (2026)", url: "https://ich.org/guidelines/q1-stability-testing-of-drug-substances-and-drug-products/", note: bi("Consolidated stability guideline, Step 4 on 17 November 2026", "راهنمای یکپارچه پایداری، Step 4 در 17 November 2026") },
  { label: "EMA Q1 Step 5", url: "https://www.ema.europa.eu/en/documents/scientific-guideline/ich-q1-guideline-stability-testing-drug-substances-drug-products-step-5_en.pdf", note: bi("EU adoption 10 December 2026; effective 10 June 2027", "پذیرش در اتحادیه اروپا 10 December 2026؛ اجرا از 10 June 2027") },
  { label: "ICH quality guidelines", url: "https://www.ich.org/page/quality-guidelines", note: bi("Q1–Q14", "Q1 تا Q14") },
  { label: "ICH multidisciplinary guidelines", url: "https://www.ich.org/page/multidisciplinary-guidelines", note: bi("M4, M8, M9, M10, M13", "M4، M8، M9، M10، M13") },
  { label: "ICH M13B overview", url: "https://ich.org/guidelines/m13b/", note: bi("Overview lists 23 July 2026, different from the final PDF", "در صفحه معرفی تاریخ 23 July 2026 درج شده که با PDF نهایی متفاوت است") },
  { label: "ICH M13B final guideline", url: "https://ich.org/wp-content/uploads/2026/10/ICH_M13B-Final-Guideline_2026_0717.pdf", note: bi("Document reference: final PDF records Step 4 on 4 August 2026", "مرجع سند: تاریخ Step 4 در PDF نهایی 4 August 2026 است") },
  { label: "ICH M13B Q&A", url: "https://ich.org/wp-content/uploads/2026/10/ICH_M13B-QAs_August-04-2026_0805.pdf", note: bi("Q&A document also records adoption on 4 August 2026", "در سند پرسش و پاسخ نیز تاریخ پذیرش 4 August 2026 ثبت شده است") },
  { label: "ICH M4Q(R2)", url: "https://ich.org/guidelines-under-development/m4q-r2/", note: bi("Draft revision of CTD quality, Step 2b on 14 May 2025", "پیش‌نویس بازنگری کیفیت CTD، Step 2b در 14 May 2025") },
  { label: "ICH Q3E", url: "https://ich.org/guidelines-under-development/q3e/", note: bi("Extractables and leachables draft, Step 2b on 1 August 2025", "پیش‌نویس Extractables و Leachables، Step 2b در 1 August 2025") },
  { label: "EMA nitrosamines", url: "https://www.ema.europa.eu/en/human-regulatory-overview/post-authorisation/referral-procedures-human-medicines/nitrosamine-impurities/nitrosamine-impurities-guidance-marketing-authorisation-holders", note: bi("Q&A updated 5 November 2026; Appendix 1 updated 13 October 2026", "پرسش و پاسخ به‌روزشده در 5 November 2026؛ پیوست 1 به‌روزشده در 13 October 2026") },
  { label: "FDA nitrosamines", url: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/control-nitrosamine-impurities-human-drugs", note: bi("Control guidance Rev. 2 (September 2024) and LTL adjustment (24 September 2026)", "راهنمای کنترل بازنگری 2 (September 2024) و تعدیل LTL (24 September 2026)") },
  { label: "FDA ANDA BE guidance", url: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/bioequivalence-studies-pharmacokinetic-endpoints-drugs-submitted-under-abbreviated-new-drug", note: bi("Final guidance issued 29 May 2026", "راهنمای نهایی صادرشده در 29 May 2026") },
  { label: "FDA eCTD v4.0", url: "https://www.fda.gov/drugs/electronic-regulatory-submission-and-review/electronic-common-technical-document-ectd-v40", note: bi("New applications accepted since 16 September 2024", "پذیرش پرونده‌های جدید از 16 September 2024") },
  { label: "Iran FDA", url: "https://www.fda.gov.ir/", note: bi("Regional Module 1 and current national notices", "ماژول 1 منطقه‌ای و اطلاعیه‌های جاری ملی") },
];

export const pillarBySlug = Object.fromEntries(pillars.map((p) => [p.slug, p]));
