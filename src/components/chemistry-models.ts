// Connectivity follows the neutral parent structures in NIST Chemistry WebBook.
// Schematic coordinates in arbitrary units, no stereochemical assignments.
type Element = "C" | "O" | "N";
type Site = [element: Element, x: number, y: number, z: number, parent: number, order?: 1 | 2];
const text = (fa: string, en: string) => ({ fa, en });
const benzene = text("حلقهٔ بنزن", "Benzene ring");
const pyridine = text("حلقهٔ پیریدین", "Pyridine ring");
const acid = text("کربوکسیل", "Carboxyl");
const phenol = text("هیدروکسیل فنولی", "Phenolic OH");
const ester = text("استر", "Ester");
const amide = text("آمید", "Amide");
const amino = text("آمین آروماتیک", "Aromatic amine");
const tertiary = text("آمین نوع سوم", "Tertiary amine");
const salicyl: Site[] = [["C",2.86,0,0,0],["O",3.5,1.06,0.15,6,2],["O",3.52,-1.13,-0.2,6]];
const ortho: Site = ["O",1.37,-2.39,0,5];
const para: Site = ["N",-2.78,0,0,3];
const ethyls: Site[] = [
  ["N",8.45,0.22,0.25,10], ["C",9.15,-0.96,0.82,11], ["C",10.58,-0.84,0.54,12],
  ["C",9.05,1.42,-0.36,11], ["C",10.47,1.58,0.14,14],
];

function lesson(cas: string, name: ReturnType<typeof text>, formula: string, nitrogen: number,
  parts: [ReturnType<typeof text>, Site[]][], insight: ReturnType<typeof text>,
  question: ReturnType<typeof text>, answer: number, explanation: ReturnType<typeof text>, pair: number) {
  const atoms = Array.from({ length: 6 }, (_, i) => ({
    element: (i === nitrogen ? "N" : "C") as Element,
    x: 1.4 * Math.cos(i * Math.PI / 3), y: 1.4 * Math.sin(i * Math.PI / 3), z: 0, group: 0,
  }));
  const bonds = atoms.map((_, i) => [i, (i + 1) % 6, i % 2 ? 1 : 2]);
  parts.forEach(([, sites], i) => {
    for (const [element, x, y, z, parent, order = 1] of sites) {
      bonds.push([parent, atoms.length, order]);
      atoms.push({ element, x, y, z, group: i + 1 });
    }
  });
  for (const axis of ["x","y","z"] as const) {
    const coords = atoms.map(a => a[axis]);
    const center = (Math.min(...coords) + Math.max(...coords)) / 2;
    atoms.forEach(a => { a[axis] -= center; });
  }
  const radius = Math.max(...atoms.map(a => Math.hypot(a.x, a.y, a.z)));
  const groups = [nitrogen < 0 ? benzene : pyridine, ...parts.map(([label]) => label)];
  return { name, formula, cas, atoms, bonds, groups, radius, insight, question, answer, explanation, pair };
}

export const lessons = [
  lesson("50-78-2", text("آسپرین","Aspirin"), "C9H8O4", -1, [
    [acid,salicyl], [ester,[ortho,["C",0.68,-3.45,0.57,9],["O",-0.49,-3.51,0.88,10,2],["C",1.53,-4.66,0.74,10]]],
  ], text("در آسپرین، اکسیژن فنولی سالیسیلیک اسید بخشی از استر شده است. کربوکسیل همچنان آزاد است.",
    "The phenolic oxygen of salicylic acid is part of an ester in aspirin. The carboxyl group remains free."),
  text("کدام گروه از طریق اکسیژن به حلقه وصل است؟","Which group connects to the ring through oxygen?"), 2,
  text("مسیر حلقه تا کربونیل استر از یک اکسیژن می‌گذرد.","An oxygen bridges the ring and the ester carbonyl."),1),

  lesson("69-72-7",text("سالیسیلیک اسید","Salicylic acid"),"C7H6O3",-1,[
    [acid,salicyl],[phenol,[ortho]],
  ],text("دو جانشین روی کربن‌های مجاورند. این آرایش را اُرتو می‌نامند. هر دو گروه OH دارند، اما فقط یکی مستقیماً روی حلقه است.",
    "The substituents are adjacent (ortho). Both contain OH, but only one OH attaches directly to the ring."),
  text("کدام جانشین پیوند دوگانهٔ کربن و اکسیژن دارد؟","Which substituent contains a carbon–oxygen double bond?"),1,
  text("کربوکسیل هم کربونیل دارد و هم هیدروکسیل.","Carboxyl contains both carbonyl and hydroxyl."),2),

  lesson("119-36-8",text("متیل سالیسیلات","Methyl salicylate"),"C8H8O3",-1,[
    [ester,[...salicyl,["C",4.93,-1.08,0.03,8]]],[phenol,[ortho]],
  ],text("برخلاف آسپرین، اینجا بخش کربوکسیلی سالیسیلیک اسید به استر تبدیل شده و OH فنولی آزاد مانده است.",
    "Unlike aspirin, this ester involves the carboxyl group of salicylic acid. The phenolic OH stays free."),
  text("کدام گروه با پیوند مستقیم اکسیژن به کربن متیل مشخص می‌شود؟","Which group contains an oxygen bonded to a methyl carbon?"),1,
  text("اکسیژن تک‌پیوندی استر به متیل متصل است.","The single-bonded ester oxygen carries the methyl group."),0),

  lesson("103-90-2",text("استامینوفن","Paracetamol"),"C8H9NO2",-1,[
    [phenol,[["O",-2.76,0,0,3]]],
    [amide,[["N",2.8,0,0,0],["C",3.5,1.14,0.31,7],["O",2.91,2.16,0.57,8,2],["C",5,1.08,0.29,8]]],
  ],text("هیدروکسیل و گروه استامید در دو سوی مقابل حلقه قرار دارند. این آرایش پارا است. نیتروژن آمیدی را با آمین آزاد اشتباه نگیر.",
    "The phenolic OH and acetamido substituent are opposite (para). The nitrogen is part of an amide, not a free amine."),
  text("کدام گروه پیوند مستقیم نیتروژن به کربن کربونیل دارد؟","Where is nitrogen bonded directly to a carbonyl carbon?"),2,
  text("اتصال مستقیم کربونیل به نیتروژن مشخصهٔ آمید است.","A direct carbonyl carbon–nitrogen bond identifies the amide."),0),

  lesson("94-09-7",text("بنزوکائین","Benzocaine"),"C9H11NO2",-1,[
    [ester,[...salicyl,["C",4.95,-1.1,0.12,8],["C",5.62,0.18,0.53,9]]],[amino,[para]],
  ],text("از کربونیل به سمت زنجیره برو. پس از اکسیژن استری فقط دو کربن می‌بینی. پروکائین را کنار آن بگذار و انتهای زنجیره را مقایسه کن.",
    "Trace the chain from the carbonyl. Only two carbons follow the ester oxygen. Compare the end of this chain with procaine."),
  text("کدام گروه حاوی تنها نیتروژن مولکول است؟","Which group contains the only nitrogen?"),2,
  text("نیتروژن به کربن حلقه متصل است و در پیوند استری نقشی ندارد.","The nitrogen attaches to the ring, outside the ester linkage."),5),

  lesson("59-46-1",text("پروکائین","Procaine"),"C13H20N2O2",-1,[
    [ester,salicyl],[text("پل اتیلنی","Ethylene bridge"),[["C",4.96,-1.12,0.18,8],["C",5.65,0.21,0.4,9]]],
    [tertiary,ethyls.map(([e,x,y,z,p]) => [e,x-1.4,y,z,p] as Site)],[amino,[para]],
  ],text("دو نیتروژن با محیط متفاوت وجود دارد. یکی به حلقه وصل است و دیگری در انتهای زنجیره به سه کربن متصل است.",
    "The two nitrogens have different neighbours. One is attached to the ring and the other to three aliphatic carbons."),
  text("کدام گروه نیتروژنی در بنزوکائین وجود ندارد؟","Which nitrogen group is absent from benzocaine?"),3,
  text("آمین نوع سوم در انتهای زنجیرهٔ پروکائین قرار دارد.","The tertiary amine is on the side chain of procaine."),4),

  lesson("98-92-0",text("نیکوتینامید","Nicotinamide"),"C6H6N2O",2,[
    [amide,[["C",2.87,0,0,0],["O",3.48,1.06,0.1,6,2],["N",3.56,-1.12,-0.14,6]]],
  ],text("نیکوتینامید یا نیاسینامید دو نیتروژن دارد. یکی جزئی از حلقهٔ پیریدین است و دیگری در آمید بیرون حلقه قرار دارد.",
    "Nicotinamide (niacinamide) has a pyridine nitrogen and an exocyclic amide nitrogen. The amide is at position 3 relative to the ring nitrogen."),
  text("کدام بخش دارای نیتروژن داخل حلقه است؟","Which part contains a ring nitrogen?"),0,
  text("در پیریدین یکی از شش رأس حلقه نیتروژن است.","One of the six pyridine ring atoms is nitrogen."),7),

  lesson("54-85-3",text("ایزونیازید","Isoniazid"),"C6H7N3O",3,[
    [text("هیدرازید","Hydrazide"),[["C",2.87,0,0,0],["O",3.48,1.06,0.1,6,2],["N",3.56,-1.12,-0.14,6],["N",4.94,-1.1,0.18,8]]],
  ],text("نیتروژن حلقه روبه‌روی جانشین است. در زنجیرهٔ جانبی به دنبال دو نیتروژن متصل به هم بگرد و آن را با نیکوتینامید مقایسه کن.",
    "The ring nitrogen lies opposite the substituent. Find two linked nitrogens outside the ring and compare with nicotinamide."),
  text("کدام بخش یک پیوند نیتروژن به نیتروژن دارد؟","Where is the nitrogen–nitrogen bond?"),1,
  text("دو نیتروژن مجاور بخشی از هیدرازید هستند.","The adjacent nitrogens belong to the hydrazide."),6),

  lesson("15687-27-1",text("ایبوپروفن","Ibuprofen"),"C13H18O2",-1,[
    [text("کربن آلفا و متیل","Alpha carbon and methyl"),[["C",2.91,0,0,0],["C",3.43,-1.12,0.88,6]]],
    [acid,[["C",3.56,1.22,-0.58,6],["O",2.93,2.26,-0.77,8,2],["O",4.91,1.24,-0.81,8]]],
    [text("ایزوبوتیل","Isobutyl"),[["C",-2.9,0,0,3],["C",-3.61,-1.28,0.45,11],["C",-5.09,-1.12,0.14,12],["C",-3.24,-1.6,1.88,12]]],
  ],text("کربن آلفا به حلقه، متیل، کربوکسیل و هیدروژن وصل است و مرکز کایرال محسوب می‌شود. مدل پیکربندی فضایی خاصی را تعیین نمی‌کند.",
    "The alpha carbon has four distinct neighbours: aryl, methyl, carboxyl and hydrogen. This illustration assigns no specific stereochemistry."),
  text("هر دو اکسیژن در کدام بخش قرار دارند؟","Which part contains both oxygen atoms?"),2,
  text("هر دو اکسیژن به یک کربن کربوکسیلی وصل هستند.","Both oxygen atoms attach to the same carboxyl carbon."),0),

  lesson("137-58-6",text("لیدوکائین","Lidocaine"),"C14H22N2O",-1,[
    [text("دو متیل روی حلقه","Ring methyls"),[["C",1.46,2.5,0,1],["C",1.46,-2.5,0,5]]],
    [amide,[["N",2.8,0,0,0],["C",3.52,1,0.61,8],["O",2.99,1.79,1.39,9,2]]],
    [text("پل متیلن","Methylene bridge"),[["C",5,1.04,0.32,9]]],
    [tertiary,[["N",5.67,-0.28,0,11],["C",7.06,-0.39,0.45,12],["C",7.99,0.68,-0.11,13],["C",5.09,-1.39,-0.78,12],["C",5.94,-2.6,-0.68,15]]],
  ],text("هم لیدوکائین و هم پروکائین آمین نوع سوم دارند. برای تشخیص تفاوت، همسایهٔ کربونیل را بررسی کن. اینجا نیتروژن به آن وصل است.",
    "Both lidocaine and procaine have a tertiary amine. Look at the carbonyl neighbour to tell them apart. Here it is nitrogen."),
  text("کدام بخش حاوی نیتروژن متصل به کربونیل است؟","Which part contains the nitrogen attached to the carbonyl?"),2,
  text("در لیدوکائین رابط آمیدی است و در پروکائین استری.","Lidocaine has an amide linker and procaine an ester linker."),5),
];
