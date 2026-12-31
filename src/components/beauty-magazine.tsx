"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { beautyArticles } from "../content/beauty-articles";
import { beautyStories as stories } from "../content/beauty";

const icons = {
  search:"M19 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM17 16l5 6",
  save:"M5 3h14v18l-7-4-7 4Z",
  close:"M5 5l14 14M5 19 19 5",
  arrow:"M21 12H3m7-7-7 7 7 7",
};
function Icon({name,fill=false}:{name:keyof typeof icons;fill?:boolean}){
  return <svg width="21" height="21" viewBox="0 0 24 24" fill={fill?"currentColor":"none"} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icons[name]}/></svg>;
}
const key = "pharmavault.beauty.saved";
const normalize = (s:string)=>s.toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s‌ٔ]/g,"");
type Story = typeof stories[number];
type Article = (typeof beautyArticles)[number];
function DateLine({story}:{story:Story}){
  if (!story.date) return null;
  return <time dateTime={story.date}>{new Date(story.date).toLocaleDateString("fa-IR-u-ca-gregory-nu-latn",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</time>;
}
function Photo({story}:{story:Story}){
  return <Image src={"/beauty/"+story.image+".webp"} width={508} height={508} unoptimized alt="" />;
}
export function BeautyMagazine(){
  const [category,setCategory]=useState("همه");
  const [saved,setSaved]=useState<string[]>([]);
  const [query,setQuery]=useState("");
  const [search,setSearch]=useState(false);
  const [active,setActive]=useState<Story|null>(null);
  const [slide,setSlide]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    try {
      const stored=JSON.parse(localStorage.getItem(key) || "[]");
      if(Array.isArray(stored)) {
        const ids = [...stories.map(s=>s.id), ...beautyArticles.map(a=>a.slug)];
        const frame = requestAnimationFrame(() => setSaved(ids.filter(id=>stored.includes(id))));
        return () => cancelAnimationFrame(frame);
      }
    } catch { /* Storage may be unavailable in private browsing. */ }
  },[]);
  useEffect(()=>{if(active)dialog.current?.showModal()},[active]);
  const onlySaved=category==="ذخیره‌ها";
  function filter(c:string){setCategory(c);setSearch(false);setQuery("")}
  function bookmark(id:string, title:string){
    const on=saved.includes(id);
    return <button type="button" className="bv-save" aria-label={(on?"حذف از ذخیره‌ها، ":"ذخیره، ")+title} aria-pressed={on} onClick={()=>{
      const next=on?saved.filter(x=>x!==id):[...saved,id];
      setSaved(next);
      try{localStorage.setItem(key,JSON.stringify(next))}catch{ /* Keep session state. */ }
    }}><Icon name="save" fill={on}/></button>
  }
  const guides=stories.filter(s=>!s.date);
  const cover=guides[[0,4,2][slide]];
  const home=category==="همه"&&!query;
  const items=stories.filter(s=>(!home||s!==cover)&&(category==="همه"||(onlySaved?saved.includes(s.id):s.category===category))&&normalize([s.title,s.subtitle,s.category,s.publisher,s.date,s.intro,...s.sections.flat()].join(" ")).includes(normalize(query)));
  const articles=beautyArticles.filter(a=>(category==="همه"||(onlySaved?saved.includes(a.slug):a.category===category))&&normalize([a.title,a.category,a.author,a.date,a.intro,a.description].join(" ")).includes(normalize(query)));
  return <div className="bv" dir="rtl" lang="fa">
    <div className="bv-inner">
      <header className="bv-head">
        <button aria-label="جست‌وجو در مجله" aria-expanded={search} onClick={()=>{setSearch(!search);setQuery("");setCategory("همه")}}><Icon name={search?"close":"search"}/></button>
        <h1 dir="ltr">PharmaVault <em>Beauty</em></h1>
        <button aria-label="مطالب ذخیره‌شده" aria-pressed={onlySaved} onClick={()=>filter(onlySaved?"همه":"ذخیره‌ها")}><Icon name="save" fill={onlySaved}/>{saved.length>0&&<sup>{saved.length}</sup>}</button>
      </header>
      {search&&<input type="search" autoFocus placeholder="جست‌وجو در مجله، مثلاً ضدآفتاب" aria-label="جست‌وجو" value={query} onChange={e=>setQuery(e.target.value)}/>}
      <nav aria-label="موضوعات مجله">{["همه","پوست","مو","آرایش","ترکیبات","اخبار"].map(c=><button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c}</button>)}</nav>
      {home&&<section className="bv-cover" aria-label="انتخاب سردبیر">
        <div className="bv-photo"><Photo story={cover}/></div>
        <div className="bv-copy" aria-live="polite">
          <div className="bv-kicker">انتخاب سردبیر</div>
          <h2>{cover.title}</h2>{cover.subtitle&&<strong>{cover.subtitle}</strong>}
          <p>{cover.intro}</p>
          <button className="bv-read" onClick={()=>setActive(cover)}>خواندن مطلب <Icon name="arrow"/></button>
        </div>
        <div className="bv-slider">{[0,1,2].map(n=><button key={n} aria-label={"مطلب ویژه "+(n+1)} aria-pressed={slide===n} onClick={()=>setSlide(n)}/>)}</div>
      </section>}
      <div className="bv-title"><h2>{query?"نتایج جست‌وجو":home?"تازه‌های زیبایی":category}</h2><span/>{!home&&<button onClick={()=>filter("همه")}>همهٔ مطالب</button>}</div>
      {(articles.length>0||items.some(s=>s.date))&&<div className="bv-news">{articles.map((a:Article)=><article key={a.slug}>
        <Link className="bv-headline" href={"/fa/beauty/"+a.slug}>
          <small><time dateTime={a.date}>{a.dateFa}</time> · {a.author}</small><h3>{a.title}</h3>
        </Link>{bookmark(a.slug, a.title)}
      </article>)}{items.filter(s=>s.date).map(s=><article key={s.id}>
        <button className="bv-headline" onClick={()=>setActive(s)}>
          <small><DateLine story={s}/> · {s.publisher}</small><h3>{s.title}</h3>
        </button>{bookmark(s.id, s.title)}
      </article>)}</div>}
      {home&&<div className="bv-title"><h2>راهنمای زیبایی</h2><span/></div>}
      <div className="bv-grid">{items.filter(s=>!s.date).map(s=><article key={s.id}>
        <button className="bv-card" onClick={()=>setActive(s)}>
          <div className="bv-photo"><Photo story={s}/></div>
          <small>{s.category} <i/> 1 دقیقه مطالعه</small>
          <h3>{s.title}</h3><p>{s.intro}</p>
        </button>{bookmark(s.id, s.title)}
      </article>)}</div>
      {!items.length&&!articles.length&&<p className="bv-empty">{onlySaved?"با زدن نشانک کنار هر مطلب، آن را اینجا نگه دارید.":"مطلبی پیدا نشد. واژهٔ دیگری را امتحان کنید."}</p>}
      <dialog ref={dialog} aria-labelledby="bv-story" onClose={()=>setActive(null)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
        {active&&<article key={active.id}>
          <div className="bv-tools"><button aria-label="بستن" onClick={()=>dialog.current?.close()}><Icon name="close"/></button><b>{active.category}</b>{bookmark(active.id, active.title)}</div>
          {!active.date&&<Photo story={active}/>}<div className="bv-body">
            {active.date&&<small><DateLine story={active}/> · {active.publisher}</small>}<h2 id="bv-story">{active.title} {active.subtitle}</h2><p>{active.intro}</p>
            {active.sections.map(([title,text])=><section key={title}><h3>{title}</h3><p>{text}</p></section>)}
            <a href={active.source} target="_blank" rel="noopener noreferrer">منبع | {active.publisher ? active.publisher : active.source.includes("aad.org")?"آکادمی پوست آمریکا":"سازمان غذا و داروی آمریکا"} ↗</a>
          </div>
        </article>}
      </dialog>
    </div>
  </div>
}
