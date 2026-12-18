import { bi } from "@/i18n/bi";

const ltr = (s: string) => `\u2066${s}\u2069`;

/** Copy for PharmaVault AI. Latin names and quantities are isolated so they keep their order in Persian. */
export const aiCopy = {
  nav: bi("PharmaVault AI", "PharmaVault AI"),
  title: bi("PharmaVault AI", "PharmaVault AI"),
  description: bi(
    "Ask about formulation, analysis, calculations, handbooks, SOPs and the supplier bank. Answers are informational and must be checked against the official SmPC, pharmacopoeia or regulatory source.",
    `پرسش درباره فرمولاسیون، آنالیز، محاسبات، هندبوک‌ها، ${ltr("SOP")}ها و بانک تأمین‌کنندگان. پاسخ‌ها اطلاع‌رسانی است و باید با ${ltr("SmPC")} رسمی، فارماکوپه یا منبع رگولاتوری تطبیق داده شود.`,
  ),
  eyebrow: bi("PharmaVault Router", "PharmaVault Router"),
  lead: bi(
    "PharmaVault Router sends each question to the fitting model: formulation and regulatory reasoning to PharmaVault Model 1, a PDF or an image to PharmaVault Model 2, and a short question or a calculation to PharmaVault Model 3. Related passages come from the PharmaVault Knowledge Base, and PharmaVault Guard checks the question and the answer.",
    `${ltr("PharmaVault Router")} هر پرسش را به مدل متناسب می‌فرستد: استدلال فرمولاسیون و رگولاتوری به ${ltr("PharmaVault Model 1")}، فایل ${ltr("PDF")} یا تصویر به ${ltr("PharmaVault Model 2")}، و پرسش کوتاه یا محاسبه به ${ltr("PharmaVault Model 3")}. گذرهای مرتبط از ${ltr("PharmaVault Knowledge Base")} کنار پاسخ می‌آید و ${ltr("PharmaVault Guard")} پرسش و پاسخ را بررسی می‌کند.`,
  ),
  models: [
    bi("PharmaVault Model 1 — formulation and regulatory reasoning", `${ltr("PharmaVault Model 1")} — فرمولاسیون و رگولاتوری`),
    bi("PharmaVault Model 2 — PDF and images", `${ltr("PharmaVault Model 2")} — ${ltr("PDF")} و تصویر`),
    bi("PharmaVault Model 3 — short questions and calculations", `${ltr("PharmaVault Model 3")} — پرسش کوتاه و محاسبه`),
  ],
  disclaimer: bi(
    "Answers are informational only. Check them against the official SmPC, the pharmacopoeia and the applicable regulatory source before any manufacturing, release or submission decision. PharmaVault AI does not determine a dose for a specific patient and does not prescribe.",
    `پاسخ‌ها صرفاً اطلاع‌رسانی است. پیش از هر تصمیم تولید، آزادسازی یا ثبت، آن‌ها را با ${ltr("SmPC")} رسمی، فارماکوپه و منبع رگولاتوری مربوط تطبیق دهید. ${ltr("PharmaVault AI")} برای بیمار مشخص دوز تعیین نمی‌کند و تجویز انجام نمی‌دهد.`,
  ),
  unconfigured: bi(
    "PharmaVault AI is not configured on the server yet. This page stays available, and answers start once the service is set up.",
    `سرویس ${ltr("PharmaVault AI")} روی سرور هنوز پیکربندی نشده است. این صفحه در دسترس می‌ماند و پاسخ‌گویی پس از تنظیم سرویس فعال می‌شود.`,
  ),
  auth: bi("Sign in to send a question.", "برای ارسال پرسش، وارد حساب کاربری شوید."),
  signIn: bi("Sign in", "ورود به حساب"),
  quota: bi(
    "Today's limit for this account has been reached. You can ask again tomorrow.",
    "سقف استفاده امروز برای این حساب تکمیل شده است. فردا دوباره می‌توانید پرسش بفرستید.",
  ),
  rate: bi(
    "Questions were sent one after another. Please wait a moment and try again.",
    "پرسش‌ها پشت‌سرهم ارسال شده‌اند. لطفاً کمی بعد دوباره تلاش کنید.",
  ),
  upstream: bi(
    "PharmaVault Model did not answer just now. Please try again shortly.",
    `در این لحظه ${ltr("PharmaVault Model")} پاسخ نداد. لطفاً کمی بعد دوباره تلاش کنید.`,
  ),
  badRequest: bi("The question could not be read. Write it again, or attach a PDF or an image.", "پرسش خوانده نشد. آن را دوباره بنویسید، یا یک PDF یا تصویر پیوست کنید."),
  badFile: bi(
    "Only a PDF or an image (PNG, JPEG, WebP, GIF) is accepted, up to 4 MB, and at most 2 files.",
    `فقط فایل ${ltr("PDF")} یا تصویر (${ltr("PNG")}، ${ltr("JPEG")}، ${ltr("WebP")}، ${ltr("GIF")}) تا ${ltr("4 MB")} پذیرفته می‌شود، و حداکثر 2 فایل.`,
  ),
  patientDose: bi(
    "PharmaVault AI does not determine a dose for a specific patient and does not prescribe. You can ask about formulation, manufacturing calculations and the technical sources on this site. A clinical decision belongs to the prescriber and the official SmPC.",
    `${ltr("PharmaVault AI")} برای بیمار مشخص دوز تعیین نمی‌کند و تجویز انجام نمی‌دهد. پرسش درباره فرمولاسیون، محاسبات تولید و منابع فنی همین سایت را می‌توانید مطرح کنید. تصمیم بالینی با پزشک درمانگر و ${ltr("SmPC")} رسمی است.`,
  ),
  injection: bi(
    "This request cannot be processed. Please ask a technical question about formulation, analysis or regulatory requirements.",
    "این درخواست قابل پردازش نیست. پرسش فنی خود را درباره فرمولاسیون، آنالیز یا الزامات رگولاتوری بنویسید.",
  ),
  placeholder: bi("Write a technical question. Shift and Enter starts a new line.", `پرسش فنی خود را بنویسید. ${ltr("Shift")} و ${ltr("Enter")} خط تازه می‌سازد.`),
  send: bi("Send", "ارسال"),
  sending: bi("Preparing the answer…", "در حال بررسی منابع و تهیه پاسخ…"),
  attach: bi("Attach a PDF or an image", "پیوست PDF یا تصویر"),
  removeFile: bi("Remove file", "حذف فایل"),
  micStart: bi("Record a question", "ضبط پرسش"),
  micStop: bi("Stop recording", "پایان ضبط"),
  recording: bi("Recording… {n}", `در حال ضبط… ${ltr("{n}")}`),
  transcribing: bi("Turning speech into text…", "در حال تبدیل گفتار به متن…"),
  micUnsupported: bi(
    "This browser cannot record audio. Write the question instead.",
    "این مرورگر امکان ضبط صدا ندارد. پرسش را بنویسید.",
  ),
  micDenied: bi(
    "Microphone access was denied. Allow the microphone for this site, or write the question.",
    "دسترسی به میکروفون داده نشد. میکروفون را برای این سایت مجاز کنید، یا پرسش را بنویسید.",
  ),
  micMissing: bi("No microphone was found. Write the question instead.", "میکروفونی پیدا نشد. پرسش را بنویسید."),
  micFailed: bi(
    "The microphone could not be started. Check the browser permission, or write the question.",
    "میکروفون شروع نشد. اجازه مرورگر را بررسی کنید، یا پرسش را بنویسید.",
  ),
  voiceUnavailable: bi(
    "Speech transcription is not available with this PharmaVault AI setup. You can still write the question.",
    `تبدیل گفتار به متن در این پیکربندی ${ltr("PharmaVault AI")} در دسترس نیست. پرسش را همچنان می‌توانید بنویسید.`,
  ),
  voiceUpstream: bi(
    "The recording could not be transcribed. Please try again, or write the question.",
    "ضبط به متن تبدیل نشد. لطفاً دوباره تلاش کنید، یا پرسش را بنویسید.",
  ),
  voiceEmpty: bi(
    "No speech was recognized. Try again, or write the question.",
    "گفتاری تشخیص داده نشد. دوباره تلاش کنید، یا پرسش را بنویسید.",
  ),
  voiceTooBig: bi(
    "The recording is too large. Record a shorter question, up to 60 s.",
    `حجم ضبط بیش از حد است. پرسش کوتاه‌تری ضبط کنید، حداکثر ${ltr("60 s")}.`,
  ),
  voiceBad: bi("The recording could not be read. Try again, or write the question.", "ضبط خوانده نشد. دوباره تلاش کنید، یا پرسش را بنویسید."),
  voiceQuota: bi(
    "Today's limit for speech transcription has been reached. You can still write the question.",
    "سقف تبدیل گفتار امروز تکمیل شده است. پرسش را همچنان می‌توانید بنویسید.",
  ),
  voiceRate: bi(
    "Recordings were sent one after another. Please wait a moment, or write the question.",
    "ضبط‌ها پشت‌سرهم ارسال شده‌اند. لطفاً کمی بعد دوباره تلاش کنید، یا پرسش را بنویسید.",
  ),
  transcriptReady: bi(
    "The text is in the question box. Correct it if needed, then send.",
    "متن در جعبه پرسش قرار گرفت. در صورت نیاز آن را اصلاح کنید و سپس ارسال کنید.",
  ),
  listen: bi("Listen to the answer", "شنیدن پاسخ"),
  stopListen: bi("Stop playback", "توقف پخش"),
  examplesTitle: bi("Example questions", "نمونه پرسش"),
  continueAnswer: bi("Continue the answer", "ادامه پاسخ"),
  formulaReport: bi("Printable report", "گزارش قابل چاپ"),
  formulaCsv: bi("Spreadsheet (CSV)", "صفحه گسترده (CSV)"),
  formulaInputs: bi("Interpreted inputs", "ورودی‌های تفسیرشده"),
  examples: [
    bi(
      "Why does over-wetting in wet granulation slow dissolution, and what change to the binder level is usual?",
      `چرا مرطوب‌شدن بیش از حد در ${ltr("Wet granulation")} انحلال را کند می‌کند و تغییر معمول مقدار ${ltr("Binder")} چیست؟`,
    ),
    bi(
      "Calculate the Carr index and the Hausner ratio for a bulk density of 0.45 g/mL and a tapped density of 0.58 g/mL.",
      `شاخص ${ltr("Carr")} و نسبت ${ltr("Hausner")} را برای دانسیته توده ${ltr("0.45 g/mL")} و دانسیته ضربه‌ای ${ltr("0.58 g/mL")} حساب کنید.`,
    ),
    bi(
      "Which parameters are usually checked in HPLC system suitability?",
      `در ${ltr("System suitability")} برای ${ltr("HPLC")} کدام پارامترها معمولاً بررسی می‌شوند؟`,
    ),
    bi(
      "Propose a starting formula for an Ibuprofen film-coated tablet at 400 mg.",
      `فرمول شروع قرص ${ltr("Film-coated")} از ${ltr("Ibuprofen")} با قدرت ${ltr("400 mg")} را پیشنهاد کنید.`,
    ),
  ],
  sources: bi("Related passages from the PharmaVault Knowledge Base", `گذرهای مرتبط از ${ltr("PharmaVault Knowledge Base")}`),
  fallback: bi("Answered by the fallback PharmaVault Model.", "پاسخ با مدل جایگزین PharmaVault داده شد."),
  guardLabel: bi("PharmaVault Guard", "PharmaVault Guard"),
  remaining: bi("{n} questions left today", "درخواست باقی‌مانده امروز: {n}"),
  newChat: bi("New conversation", "گفتگوی تازه"),
  you: bi("You", "شما"),
  empty: bi("Write a question first.", "ابتدا پرسش را بنویسید."),
  toolsCard: bi(
    "Formulation, calculations, documents and the site's own sources, with a check before the answer is shown.",
    "فرمولاسیون، محاسبات، سندها و منابع خود سایت، با بررسی پیش از نمایش پاسخ.",
  ),
  network: bi("The connection to PharmaVault AI failed. Please try again.", `ارتباط با ${ltr("PharmaVault AI")} برقرار نشد. لطفاً دوباره تلاش کنید.`),
};
