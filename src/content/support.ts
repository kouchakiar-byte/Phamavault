import { bi } from "@/i18n/bi";

const ltr = (s: string) => `\u2066${s}\u2069`;

/** Copy for the floating online-support panel. Latin names stay isolated in Persian. */
export const supportCopy = {
  button: bi("Online support", "پشتیبانی آنلاین"),
  title: bi("PharmaVault AI", "پشتیبانی فارماوالت"),
  subtitle: bi("Site help from PharmaVault AI", `راهنمای سایت با ${ltr("PharmaVault AI")}`),
  close: bi("Close support", "بستن پشتیبانی"),
  placeholder: bi("Ask about the site, plans or your account.", "پرسش خود را درباره سایت، اشتراک یا حساب بنویسید."),
  send: bi("Send", "ارسال"),
  sending: bi("Preparing the answer…", "در حال تهیه پاسخ…"),
  empty: bi(
    "Ask how to find a section, a calculator, a plan or your account. Medical and dosing questions belong in PharmaVault AI or the pharmacy tools.",
    `بپرسید یک بخش، ماشین‌حساب، طرح اشتراک یا حساب کاربری را کجا پیدا کنید. پرسش پزشکی و دوز در ${ltr("PharmaVault AI")} یا ابزارهای داروخانه پاسخ داده می‌شود.`,
  ),
  contactLead: bi("Human support", "پشتیبانی انسانی"),
  contactPage: bi("Contact page", "صفحه تماس"),
  email: bi("Email", "ایمیل"),
  phone: bi("Phone", "تلفن"),
  hours: bi("Hours", "ساعات پاسخگویی"),
  unconfigured: bi(
    "PharmaVault AI is not configured on the server yet. Use the contact details below.",
    `سرویس ${ltr("PharmaVault AI")} روی سرور هنوز پیکربندی نشده است. از راه‌های تماس زیر استفاده کنید.`,
  ),
  rate: bi(
    "Questions were sent one after another. Please wait a moment and try again.",
    "پرسش‌ها پشت‌سرهم ارسال شده‌اند. لطفاً کمی بعد دوباره تلاش کنید.",
  ),
  quota: bi(
    "Today's support limit has been reached. You can ask again tomorrow, or use the contact details below.",
    "سقف پشتیبانی امروز تکمیل شده است. فردا دوباره بپرسید، یا از راه‌های تماس زیر استفاده کنید.",
  ),
  upstream: bi(
    "PharmaVault AI did not answer just now. Please try again shortly, or use the contact details below.",
    `در این لحظه ${ltr("PharmaVault AI")} پاسخ نداد. کمی بعد دوباره تلاش کنید، یا از راه‌های تماس زیر استفاده کنید.`,
  ),
  badRequest: bi("The question could not be read. Write it again.", "پرسش خوانده نشد. آن را دوباره بنویسید."),
  injection: bi(
    "This request cannot be processed. Please ask a question about the site, a plan or your account.",
    "این درخواست قابل پردازش نیست. پرسش خود را درباره سایت، اشتراک یا حساب کاربری بنویسید.",
  ),
  medical: bi(
    "Online support does not answer medical or dosing questions. For a technical pharmaceutical question, open PharmaVault AI. For interactions, children's oral dose by weight and pharmacy tools, open the Pharmacy section. A clinical decision belongs to the prescriber and the official SmPC.",
    `پشتیبانی آنلاین به پرسش پزشکی یا دوز پاسخ نمی‌دهد. برای پرسش فنی داروسازی، ${ltr("PharmaVault AI")} را باز کنید. برای تداخلات، محاسبه دوز خوراکی کودکان بر اساس وزن و ابزارهای داروخانه، بخش داروخانه را باز کنید. تصمیم بالینی با پزشک درمانگر و ${ltr("SmPC")} رسمی است.`,
  ),
  medicalAi: bi("Open PharmaVault AI", "باز کردن PharmaVault AI"),
  medicalPharmacy: bi("Open Pharmacy tools", "باز کردن ابزارهای داروخانه"),
  human: bi(
    "A person from the PharmaVault team can help through the contact page, email or phone below. Support hours are Saturday to Wednesday, 8:00–17:00.",
    "یکی از اعضای تیم فارماوالت از طریق صفحه تماس، ایمیل یا تلفن زیر پاسخ می‌دهد. ساعات پاسخگویی شنبه تا چهارشنبه، ساعت 8 تا 17 است.",
  ),
};
