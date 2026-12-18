export type FormulaDocument = {
  title: string;
  sourceNote: string;
  disclaimer: string;
  inputs: { label: string; value: string }[];
  columns: string[];
  rows: string[][];
  sections: { heading: string; lines: string[] }[];
};

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const LATIN = /[A-Za-z0-9µμ](?:[A-Za-z0-9µμ.%/<>°+\-]|\s(?=[A-Za-z0-9µμ<>]))*[A-Za-z0-9µμ%]|[A-Za-z0-9µμ]/g;

/**
 * Keeps an English word or a quantity together inside the RTL report.
 * Parentheses stay outside the run so a range such as "40 (425 تا 600 µm)" is not torn apart.
 */
function text(value: string): string {
  if (!/[\u0600-\u06FF]/.test(value)) return `<bdi dir="ltr">${esc(value)}</bdi>`;
  let out = "";
  let last = 0;
  for (const match of value.matchAll(LATIN)) {
    const index = match.index ?? 0;
    out += esc(value.slice(last, index));
    out += `<bdi dir="ltr">${esc(match[0])}</bdi>`;
    last = index + match[0].length;
  }
  return out + esc(value.slice(last));
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** Printable Persian report. The browser prints it or saves it as PDF. */
export function formulaHtml(doc: FormulaDocument): string {
  const inputs = doc.inputs
    .map((row) => `<dt>${text(row.label)}</dt><dd>${text(row.value)}</dd>`)
    .join("");
  const head = doc.columns.map((column) => `<th>${text(column)}</th>`).join("");
  const body = doc.rows
    .map((row) => `<tr>${row.map((cell) => `<td>${text(cell)}</td>`).join("")}</tr>`)
    .join("");
  const sections = doc.sections
    .filter((section) => section.lines.length)
    .map(
      (section) =>
        `<h2>${text(section.heading)}</h2><ul>${section.lines.map((line) => `<li>${text(line)}</li>`).join("")}</ul>`,
    )
    .join("");
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(doc.title)}</title>
<style>
  body { font-family: Tahoma, "Segoe UI", sans-serif; margin: 2rem; color: #142033; line-height: 1.75; }
  h1 { font-size: 1.45rem; margin: 0 0 0.6rem; }
  h2 { font-size: 1.05rem; margin: 1.4rem 0 0.4rem; }
  .note, .warn { border-radius: 8px; padding: 0.8rem 1rem; }
  .note { background: #f4f7fb; border: 1px solid #d5dde8; }
  .warn { background: #fff8e8; border: 1px solid #ecd9a4; margin-top: 1rem; }
  dl { display: grid; grid-template-columns: 14rem 1fr; gap: 0.25rem 1rem; margin: 1rem 0; }
  dt { font-weight: 700; }
  dd { margin: 0; }
  table { width: 100%; border-collapse: collapse; margin: 0.6rem 0 1rem; }
  th, td { border: 1px solid #d5dde6; padding: 0.35rem 0.55rem; text-align: start; vertical-align: top; }
  th { background: #f4f7fb; }
  button { font: inherit; padding: 0.45rem 0.9rem; border-radius: 999px; border: 0; background: #1f4b99; color: white; cursor: pointer; }
  @media print { .no-print { display: none; } body { margin: 1cm; } }
</style>
</head>
<body>
<button class="no-print" type="button" onclick="window.print()">چاپ یا ذخیره PDF</button>
<h1>${text(doc.title)}</h1>
<p class="note">${text(doc.sourceNote)}</p>
<dl>${inputs}</dl>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
${sections}
<p class="warn">${text(doc.disclaimer)}</p>
</body>
</html>`;
}

/** Unit and dispensing rows. Empty cells stay empty so a template does not gain invented masses. */
export function formulaCsv(columns: string[], rows: string[][]): string {
  const lines = [columns, ...rows].map((row) => row.map(csvCell).join(","));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function formulaPlain(doc: FormulaDocument): string {
  const inputs = doc.inputs.map((row) => `${row.label}: ${row.value}`).join("\n");
  const table = [doc.columns.join(" | "), ...doc.rows.map((row) => row.join(" | "))].join("\n");
  const sections = doc.sections
    .filter((section) => section.lines.length)
    .map((section) => `${section.heading}\n${section.lines.map((line) => `- ${line}`).join("\n")}`)
    .join("\n\n");
  return [doc.title, doc.sourceNote, inputs, table, sections, doc.disclaimer].filter(Boolean).join("\n\n");
}
