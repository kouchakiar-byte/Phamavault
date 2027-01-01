"use client";

import { useState } from "react";
import { ArrowUpLeft, BookOpen, ChevronDown, Printer, CalendarDays, Lightbulb } from "lucide-react";
import { issues } from "@/content/weekly";
import { isolateLatin as fa } from "@/lib/bidi";
import "./weekly.css";

export default function Weekly() {
  const [date, select] = useState(issues[0].date);
  const issue = issues.find(i => i.date === date) ?? issues[0];

  return (
    <div className="pv-week" dir="rtl" lang="fa">
      <header>
        <h1>خبرنامه هفتگی پژوهش داروسازی</h1>
        <div className="week-tools">
          <label><CalendarDays size={18} />
            <select aria-label="آرشیو شماره‌ها" value={date} onChange={e => select(e.target.value)}>
              {issues.map(i => <option key={i.date} value={i.date}>{fa("جمعه " + i.label)}</option>)}
            </select>
          </label>
          <button type="button" aria-label="چاپ یا ذخیره به صورت PDF" title="چاپ یا ذخیره به صورت PDF" onClick={() => {
            const blocks = [...document.querySelectorAll<HTMLDetailsElement>(".pv-week details:not([open])")];
            blocks.forEach(d => d.open = true);
            window.addEventListener("afterprint", () => blocks.forEach(d => d.open = false), { once: true });
            window.print();
          }}><Printer size={19}/></button>
        </div>
      </header>
      <div key={date} aria-live="polite">
        <section className={"week-cover " + issue.cover}>
          <div>
            <time dateTime={date}>{fa("جمعه " + issue.label)}</time>
            <h2>{fa(issue.heading)}</h2>
            <p>{fa(issue.lead)}</p>
            <a href="#papers">مطالعهٔ مقالات <ChevronDown size={17}/></a>
          </div>
        </section>
        <p className="week-note">{fa(issue.note)}</p>
        <div className="week-layout">
          <section id="papers">
            <h2>مرور مقالات</h2>
            {issue.papers.map((paper,index) => (
              <details key={paper.doi} open={index === 0}>
                <summary>
                  <span>{paper.topic}</span>
                  <strong>{fa(paper.headline)}</strong>
                  <ChevronDown size={20}/>
                </summary>
                <div className="week-body">
                  <small>{fa(paper.evidence)}</small>
                  <p>{fa(paper.result)}</p>
                  <h3>کاربرد پیشنهادی در صنعت</h3>
                  <p>{fa(paper.application)}</p>
                  <h3>محدودیت شواهد</h3>
                  <p>{fa(paper.limitation)}</p>
                  <footer dir="ltr" lang="en">
                    <cite>{paper.title}</cite>
                    <p>{paper.citation}</p>
                    <a target="_blank" rel="noopener noreferrer" href={"https://doi.org/" + paper.doi}>DOI: {paper.doi} <ArrowUpLeft size={15}/></a>
                  </footer>
                </div>
              </details>
            ))}
          </section>
          <aside>
            <section className="week-quiz">
              <h2><Lightbulb size={23}/> پرسش هفته</h2>
              <p>{issue.question}</p>
              <details><summary>پاسخ تحلیلی <ChevronDown size={18}/></summary><p>{issue.answer}</p></details>
            </section>
            <section className="week-index">
              <h2><BookOpen size={20}/> آرشیو خبرنامه</h2>
              {issues.map(i => <button type="button" key={i.date} aria-pressed={date === i.date} onClick={e => {
                select(i.date);
                e.currentTarget.closest(".pv-week")?.scrollIntoView({block:"start"});
              }}>
                <time dateTime={i.date}>{fa(i.label)}</time>{fa(i.heading)}
              </button>)}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
