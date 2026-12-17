/**
 * The labeled sample portfolio. Dates are placed around `today` so the 30-day
 * deadline list stays populated whenever the demo is opened.
 */

import { addDaysIso, addMonths, isoOf, parseISO } from "./calc.ts";
import { blankDoc, type ClientProject, type ProjectDoc } from "./model.ts";

const shiftMonths = (today: string, n: number) => {
  const g = parseISO(today);
  return g ? isoOf(addMonths(g, n)) : today;
};

const tick = (rows: boolean[][], stage: number, count: number) => {
  rows[stage] = rows[stage].map((v, i) => (i < count ? true : v));
};

function base(today: string, over: Partial<ProjectDoc> & Pick<ProjectDoc, "name" | "form" | "kind" | "owner" | "rag" | "stage">): ProjectDoc {
  const doc = blankDoc();
  return { ...doc, start: shiftMonths(today, -4), stabStart: shiftMonths(today, -2), ...over };
}

export function sampleProjects(today: string, locale: "fa" | "en"): ClientProject[] {
  const fa = locale === "fa";
  const sample = fa ? "نمونه" : "sample";
  const p1 = base(today, {
    name: fa ? `توسعه قرص روکش‌دار متفورمین 500 mg – ${sample}` : `Metformin 500 mg film-coated tablet – ${sample}`,
    form: fa ? "قرص روکش‌دار" : "Film-coated tablet",
    kind: fa ? "ژنریک خوراکی" : "Oral generic",
    owner: fa ? "مدیر R&D" : "R&D lead",
    milestone: fa ? "تأیید فرمولاسیون نهایی در مقیاس آزمایشگاهی" : "Confirm the laboratory-scale formulation",
    due: addDaysIso(today, 12),
    rag: "green",
    stage: 2,
    stabStart: shiftMonths(today, -6),
    qtpp: [
      { el: "Dosage form", target: fa ? "قرص روکش‌دار فیلمی" : "Film-coated tablet", why: fa ? "بلع آسان و پوشاندن طعم ماده مؤثره" : "Easier to swallow and the taste of the API is covered" },
      { el: "Dosage design", target: fa ? "قرص با آزادسازی فوری (IR)" : "Immediate-release tablet", why: fa ? "مطابقت با فرآورده مرجع" : "Matches the reference product" },
      { el: "Route of administration", target: fa ? "خوراکی" : "Oral", why: fa ? "مطابق نیاز بالینی و فرآورده مرجع" : "Matches the clinical need and the reference product" },
      { el: "Dosage strength", target: fa ? "500 mg متفورمین هیدروکلراید" : "Metformin hydrochloride 500 mg", why: fa ? "دوز رایج ثبت‌شده، به‌عنوان هدف نمونه" : "A commonly authorised strength, as a sample target" },
      { el: "Assay", target: fa ? "95.0 تا 105.0% مقدار اظهارشده" : "95.0 to 105.0% of the stated amount", why: fa ? "هدف نمونه برای دوز؛ حد رسمی باید از مونوگراف و QTPP فرآورده تعیین شود" : "Sample dose target; the official limit comes from the monograph and the product QTPP" },
      { el: "Dissolution", target: fa ? "پروفایل مشابه فرآورده مرجع" : "Profile comparable to the reference product", why: fa ? "عملکرد" : "Performance" },
      { el: "Container closure", target: fa ? "بلیستر مناسب برای رطوبت" : "A blister suited to moisture protection", why: fa ? "حفاظت در برابر رطوبت" : "Protection from moisture" },
      { el: "Stability", target: fa ? "هدف نمونه: حداقل 24 ماه" : "Sample target: at least 24 months", why: fa ? "ماندگاری تجاری؛ مدت نهایی از داده پایداری تعیین می‌شود" : "Commercial shelf life; the final period comes from stability data" },
    ],
    cqas: [
      { name: "Content Uniformity", level: "high", note: fa ? "وابسته به یکنواختی اختلاط و خواص جریان" : "Depends on blend uniformity and flow" },
      { name: "Dissolution", level: "high", note: fa ? "وابسته به اندازه ذره API، نوع Disintegrant و سختی قرص" : "Depends on API particle size, disintegrant and tablet hardness" },
      { name: "Degradation products", level: "mid", note: fa ? "وابسته به رطوبت و شرایط نگهداری" : "Depends on moisture and storage" },
      { name: "Hardness / Friability", level: "mid", note: fa ? "بر Dissolution و پایداری مکانیکی اثر دارد" : "Affects dissolution and mechanical robustness" },
    ],
    cpps: [
      { cpp: fa ? "زمان و سرعت اختلاط" : "Blend time and speed", step: "Blending", cqa: "Content Uniformity" },
      { cpp: fa ? "مقدار مایع گرانولاسیون و زمان ورزدهی" : "Granulating fluid and kneading time", step: "Wet granulation", cqa: fa ? "Dissolution، Hardness" : "Dissolution, Hardness" },
      { cpp: fa ? "رطوبت نهایی گرانول (LOD)" : "Final granule moisture (LOD)", step: "Drying", cqa: "Friability" },
      { cpp: fa ? "نیروی فشرده‌سازی" : "Compression force", step: "Compression", cqa: fa ? "Hardness، Dissolution" : "Hardness, Dissolution" },
    ],
    risks: [
      { id: "r1", mode: fa ? "یکنواختی ناکافی اختلاط" : "Poor blend uniformity", effect: fa ? "عدم یکنواختی محتوا" : "Content uniformity failure", cause: fa ? "زمان اختلاط کوتاه" : "Blend time too short", s: 8, o: 3, d: 3, action: fa ? "DoE برای زمان اختلاط و کنترل Blend Uniformity" : "DoE on blend time and blend uniformity", owner: fa ? "فرمولاسیون" : "Formulation" },
      { id: "r2", mode: fa ? "خشک‌کردن بیش از حد گرانول" : "Over-dried granules", effect: fa ? "Capping و Friability بالا" : "Capping and high friability", cause: fa ? "دمای بالا یا زمان طولانی خشک‌کردن" : "High temperature or a long drying time", s: 6, o: 4, d: 4, action: fa ? "تعیین محدوده LOD" : "Set an LOD range", owner: fa ? "توسعه فرایند" : "Process" },
      { id: "r3", mode: fa ? "چسبندگی به سنبه (Sticking)" : "Sticking to the punch", effect: fa ? "ظاهر معیوب و نوسان وزن" : "Poor appearance and weight variation", cause: fa ? "رطوبت بالا یا Lubricant ناکافی" : "High moisture or too little lubricant", s: 5, o: 5, d: 2, action: fa ? "بهینه‌سازی مقدار Lubricant و رطوبت" : "Optimise lubricant level and moisture", owner: fa ? "توسعه فرایند" : "Process" },
      { id: "r4", mode: fa ? "انحلال کندتر از مرجع" : "Dissolution slower than the reference", effect: fa ? "عدم تطابق Dissolution profile" : "Dissolution profile mismatch", cause: fa ? "سختی بالا یا Disintegrant ناکافی" : "High hardness or too little disintegrant", s: 8, o: 4, d: 2, action: fa ? "بررسی اثر نیروی فشرده‌سازی" : "Study the effect of compression force", owner: fa ? "فرمولاسیون" : "Formulation" },
    ],
    tasks: [
      { id: "t1", title: fa ? "تکمیل DoE فرمولاسیون (نسبت Disintegrant)" : "Finish the formulation DoE (disintegrant level)", who: fa ? "کارشناس فرمولاسیون" : "Formulation scientist", due: addDaysIso(today, 4), tag: fa ? "فرمولاسیون" : "Formulation", col: "doing" },
      { id: "t2", title: fa ? "آزمون مقایسه‌ای Dissolution با فرآورده مرجع" : "Comparative dissolution against the reference", who: fa ? "کارشناس QC" : "QC analyst", due: addDaysIso(today, 16), tag: fa ? "آنالیز" : "Analysis", col: "todo" },
      { id: "t3", title: fa ? "گزارش سازگاری API و Excipient" : "API–excipient compatibility report", who: fa ? "کارشناس پیش‌فرمولاسیون" : "Preformulation scientist", due: "", tag: fa ? "پیش‌فرمولاسیون" : "Preformulation", col: "done" },
    ],
    trials: ["F1", "F2", "F3"].map((id, i) => ({
      id,
      date: addDaysIso(today, -40 + i * 14),
      note: fa
        ? ["فرمول اولیه؛ Wet granulation", "افزایش Disintegrant", "کاهش Binder و تنظیم Lubricant"][i]
        : ["First formula; wet granulation", "Higher disintegrant", "Less binder and the lubricant adjusted"][i],
      ings: [
        { name: fa ? "متفورمین هیدروکلراید" : "Metformin hydrochloride", fn: "API", mg: "500" },
        { name: "Povidone K30", fn: "Binder", mg: i === 2 ? "20" : "25" },
        { name: "Croscarmellose sodium", fn: "Disintegrant", mg: i === 0 ? "15" : "25" },
        { name: "Microcrystalline cellulose", fn: "Filler", mg: i === 1 ? "55" : "60" },
        { name: "Lactose monohydrate", fn: "Filler", mg: i === 0 ? "45" : "40" },
        { name: "Magnesium stearate", fn: "Lubricant", mg: "5" },
      ],
      hardness: ["8.5", "8.1", "7.8"][i],
      friability: ["0.62", "0.48", "0.41"][i],
      disintegration: ["9", "6", "5"][i],
      assay: ["99.1", "99.6", "100.2"][i],
      diss: ["76", "84", "89"][i],
    })),
    compare: ["F1", "F2", "F3"],
    f2: [
      { t: "5", r: "38", x: "33" },
      { t: "10", r: "62", x: "57" },
      { t: "15", r: "78", x: "74" },
      { t: "20", r: "88", x: "85" },
      { t: "30", r: "96", x: "94" },
      { t: "45", r: "99", x: "98" },
    ],
    apis: [fa ? "متفورمین هیدروکلراید" : "Metformin hydrochloride"],
    excs: ["Lactose monohydrate", "Microcrystalline cellulose", "Povidone K30", "Croscarmellose sodium", "Magnesium stearate"],
    changes: [
      { id: "CC-001", desc: fa ? "تغییر منبع تأمین Povidone K30" : "Change of Povidone K30 supplier", reason: fa ? "دسترسی بهتر تأمین‌کننده جایگزین" : "Better supply from an alternative source", level: "mid", impact: fa ? "مقایسه مشخصات و یک بچ آزمایشی؛ به‌روزرسانی ماتریس سازگاری" : "Compare specifications and one trial batch; update the compatibility matrix", status: "assessing", date: addDaysIso(today, -8) },
      { id: "CC-002", desc: fa ? "تغییر جنس بلیستر از PVC به PVC/PVDC" : "Blister change from PVC to PVC/PVDC", reason: fa ? "بهبود حفاظت در برابر رطوبت" : "Better moisture protection", level: "mid", impact: fa ? "داده پایداری در بسته‌بندی جدید و به‌روزرسانی 3.2.P.7" : "Stability data in the new pack and an update of 3.2.P.7", status: "done", date: addDaysIso(today, -20) },
    ],
  });
  tick(p1.done, 0, 5);
  tick(p1.done, 1, 3);
  tick(p1.done, 5, 1);
  tick(p1.docsDone, 0, 2);
  tick(p1.docsDone, 1, 1);
  tick(p1.docsDone, 2, 1);
  tick(p1.docsDone, 3, 2);
  p1.compat = p1.apis.map(() => p1.excs.map(() => 0));

  const p2 = base(today, {
    name: fa ? `توسعه قرص آتورواستاتین 20 mg – ${sample}` : `Atorvastatin 20 mg tablet – ${sample}`,
    form: fa ? "قرص روکش‌دار" : "Film-coated tablet",
    kind: fa ? "ژنریک خوراکی" : "Oral generic",
    owner: fa ? "سرپرست فرمولاسیون" : "Formulation lead",
    milestone: fa ? "تکمیل بچ‌های Process Validation" : "Complete the process-validation batches",
    due: addDaysIso(today, 22),
    rag: "amber",
    stage: 4,
    stabStart: shiftMonths(today, -3),
    stabLong: false,
    tasks: [
      { id: "t4", title: fa ? "بررسی انحراف بچ صحه‌گذاری دوم" : "Review the deviation on validation batch 2", who: "QA", due: addDaysIso(today, 9), tag: "Validation", col: "doing" },
      { id: "t5", title: fa ? "تدوین 3.2.P.3 شرح فرایند ساخت" : "Draft 3.2.P.3 manufacturing description", who: fa ? "کارشناس رگولاتوری" : "Regulatory associate", due: addDaysIso(today, 18), tag: "CTD", col: "todo" },
    ],
    apis: [fa ? "آتورواستاتین کلسیم" : "Atorvastatin calcium"],
    excs: ["Lactose monohydrate", "Microcrystalline cellulose", "Croscarmellose sodium", "Magnesium stearate"],
    changes: [
      { id: "CC-003", desc: fa ? "افزایش زمان اختلاط نهایی از 3 به 5 min" : "Final blend time from 3 to 5 min", reason: fa ? "بهبود یکنواختی محتوا" : "Improve content uniformity", level: "low", impact: fa ? "بررسی Blend Uniformity و به‌روزرسانی دستورالعمل ساخت" : "Check blend uniformity and update the manufacturing instruction", status: "approved", date: addDaysIso(today, -6) },
    ],
    risks: [
      { id: "r5", mode: fa ? "تغییر منبع تأمین API" : "API source change", effect: fa ? "تغییر اندازه ذره و Dissolution" : "Particle size and dissolution change", cause: fa ? "تفاوت مشخصات تأمین‌کنندگان" : "Supplier specification differences", s: 7, o: 2, d: 5, action: fa ? "تعریف مشخصات اندازه ذره در ورودی" : "Set an incoming particle-size specification", owner: "QA" },
    ],
  });
  for (let i = 0; i < 4; i++) tick(p2.done, i, 5);
  tick(p2.done, 4, 2);
  tick(p2.done, 5, 3);
  tick(p2.docsDone, 0, 2);
  p2.compat = p2.apis.map(() => p2.excs.map(() => 0));

  const p3 = base(today, {
    name: fa ? `توسعه سوسپانسیون خوراکی ایبوپروفن 100 mg/5 mL – ${sample}` : `Ibuprofen oral suspension 100 mg/5 mL – ${sample}`,
    form: fa ? "سوسپانسیون خوراکی" : "Oral suspension",
    kind: fa ? "ژنریک خوراکی" : "Oral generic",
    owner: fa ? "کارشناس فرمولاسیون" : "Formulation scientist",
    milestone: fa ? "انتخاب سامانه سوسپانسیون‌کننده" : "Select the suspending system",
    due: addDaysIso(today, 20),
    rag: "green",
    stage: 1,
    tasks: [
      { id: "t6", title: fa ? "انتخاب غلظت سوسپانسیون‌کننده" : "Select the suspending-agent concentration", who: fa ? "کارشناس فرمولاسیون" : "Formulation scientist", due: addDaysIso(today, 7), tag: fa ? "فرمولاسیون" : "Formulation", col: "doing" },
    ],
    apis: [fa ? "ایبوپروفن" : "Ibuprofen"],
    excs: ["Xanthan gum", "Sorbitol", "Glycerin", "Sodium benzoate"],
  });
  tick(p3.done, 0, 2);
  p3.compat = p3.apis.map(() => p3.excs.map(() => 0));

  const p4 = base(today, {
    name: fa ? `توسعه کپسول اومپرازول 20 mg (پلت انتریک) – ${sample}` : `Omeprazole 20 mg capsule (enteric pellets) – ${sample}`,
    form: fa ? "کپسول پلت انتریک" : "Enteric-pellet capsule",
    kind: fa ? "ژنریک خوراکی" : "Oral generic",
    owner: fa ? "مدیر انتقال فناوری" : "Tech-transfer lead",
    milestone: fa ? "تأیید Scale-up به مقیاس پایلوت" : "Confirm scale-up to pilot scale",
    due: addDaysIso(today, 6),
    rag: "red",
    stage: 3,
    tasks: [
      { id: "t7", title: fa ? "تحلیل علت ریشه‌ای شکست Scale-up روکش انتریک" : "Root-cause analysis of the enteric-coat scale-up failure", who: fa ? "مدیر انتقال فناوری" : "Tech-transfer lead", due: addDaysIso(today, 3), tag: "Scale-up", col: "todo" },
    ],
    apis: [fa ? "اومپرازول" : "Omeprazole"],
    excs: ["Hypromellose", "Methacrylic acid copolymer", "Talc", "Triethyl citrate"],
    changes: [
      { id: "CC-004", desc: fa ? "تغییر پارامترهای روکش انتریک در مقیاس پایلوت" : "Enteric-coating parameters at pilot scale", reason: fa ? "شکست آزمون مقاومت در برابر اسید" : "Acid-resistance test failed", level: "high", impact: fa ? "اثر بر Dissolution در pH 6.8؛ تکرار Scale-up و ارزیابی پایداری" : "Effect on dissolution at pH 6.8; repeat scale-up and assess stability", status: "proposed", date: addDaysIso(today, -2) },
    ],
    risks: [
      { id: "r6", mode: fa ? "روکش انتریک ناکافی در مقیاس پایلوت" : "Incomplete enteric coat at pilot scale", effect: fa ? "شکست مقاومت اسیدی" : "Acid resistance fails", cause: fa ? "دمای بستر یا نرخ پاشش خارج از محدوده آزمایشگاه" : "Bed temperature or spray rate outside the laboratory range", s: 8, o: 4, d: 3, action: fa ? "بازبینی Design Space روکش" : "Review the coating design space", owner: fa ? "انتقال فناوری" : "Tech transfer" },
    ],
  });
  tick(p4.done, 0, 5);
  tick(p4.done, 1, 5);
  tick(p4.done, 2, 4);
  tick(p4.done, 3, 2);
  tick(p4.done, 5, 2);
  p4.compat = p4.apis.map(() => p4.excs.map(() => 0));

  const pack = (id: string, doc: ProjectDoc): ClientProject => ({ id, ownerId: "", shareSub: null, version: 0, role: "owner", doc });
  return [pack("sample-1", p1), pack("sample-2", p2), pack("sample-3", p3), pack("sample-4", p4)];
}
