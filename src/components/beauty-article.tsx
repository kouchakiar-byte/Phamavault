import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { BeautyArticle, BeautyArticleBlock } from "@/content/beauty-articles";
import { isolateLatin } from "@/lib/bidi";

const CITE = /\[(\d+(?:[،,]\s*\d+)*)\]/g;
const BOLD = /\*\*(.+?)\*\*/g;
const ITALIC = /\*(.+?)\*/g;
const DOI = /doi:(10\.\S+?)(?=\.\s|\.$|$)/g;
const PMID = /PMID:\s*(\d+)/g;
const URL = /https?:\/\/[^\s]+/g;

function mixed(text: string) {
  return isolateLatin(text);
}

function Cite({ ids }: { ids: string }) {
  const parts = ids.split(/[،,]\s*/);
  return (
    <span className="bv-cite" dir="ltr">
      [
      {parts.map((id, i) => (
        <span key={id}>
          {i > 0 ? "، " : ""}
          <a href={`#ref-${id}`}>{id}</a>
        </span>
      ))}
      ]
    </span>
  );
}

function Rich({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let last = 0;
  const boldParts: { start: number; end: number; inner: string }[] = [];
  for (const match of text.matchAll(BOLD)) {
    boldParts.push({ start: match.index, end: match.index + match[0].length, inner: match[1] });
  }
  const pushPlain = (chunk: string, key: string) => {
    let cursor = 0;
    for (const match of chunk.matchAll(CITE)) {
      if (match.index > cursor) nodes.push(<span key={`${key}-t-${cursor}`}>{mixed(chunk.slice(cursor, match.index))}</span>);
      nodes.push(<Cite key={`${key}-c-${match.index}`} ids={match[1]} />);
      cursor = match.index + match[0].length;
    }
    if (cursor < chunk.length) nodes.push(<span key={`${key}-t-${cursor}`}>{mixed(chunk.slice(cursor))}</span>);
  };
  boldParts.forEach((part, i) => {
    if (part.start > last) pushPlain(text.slice(last, part.start), `p${i}`);
    nodes.push(
      <strong key={`b${i}`}>
        <Rich text={part.inner} />
      </strong>,
    );
    last = part.end;
  });
  if (last < text.length) pushPlain(text.slice(last), "tail");
  if (!nodes.length) return mixed(text);
  return nodes;
}

function linkedRef(text: string) {
  const noteSplit = text.split(" — ");
  const body = noteSplit[0];
  const note = noteSplit[1];
  const tokens: { start: number; end: number; node: ReactNode }[] = [];
  for (const match of body.matchAll(ITALIC)) {
    tokens.push({ start: match.index, end: match.index + match[0].length, node: <em>{match[1]}</em> });
  }
  for (const match of body.matchAll(DOI)) {
    const doi = match[1].replace(/\.$/, "");
    tokens.push({
      start: match.index,
      end: match.index + match[0].length,
      node: (
        <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer">
          doi:{doi}
        </a>
      ),
    });
  }
  for (const match of body.matchAll(PMID)) {
    tokens.push({
      start: match.index,
      end: match.index + match[0].length,
      node: (
        <a href={`https://pubmed.ncbi.nlm.nih.gov/${match[1]}/`} target="_blank" rel="noopener noreferrer">
          PMID: {match[1]}
        </a>
      ),
    });
  }
  for (const match of body.matchAll(URL)) {
    const href = match[0].replace(/[).,]+$/, "");
    tokens.push({
      start: match.index,
      end: match.index + href.length,
      node: (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {href}
        </a>
      ),
    });
  }
  tokens.sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  tokens.forEach((token, i) => {
    if (token.start < cursor) return;
    if (token.start > cursor) nodes.push(<span key={`r${i}`}>{body.slice(cursor, token.start)}</span>);
    nodes.push(<span key={`l${i}`}>{token.node}</span>);
    cursor = token.end;
  });
  if (cursor < body.length) nodes.push(<span key="rend">{body.slice(cursor)}</span>);
  return (
    <>
      {nodes}
      {note ? (
        <span className="bv-caution bv-caution-inline" role="note">
          {note}
        </span>
      ) : null}
    </>
  );
}

function Block({ block }: { block: BeautyArticleBlock }) {
  if (block.type === "h2") return <h2>{mixed(block.text)}</h2>;
  if (block.type === "h3") return <h3>{mixed(block.text)}</h3>;
  if (block.type === "p")
    return (
      <p>
        <Rich text={block.text} />
      </p>
    );
  if (block.type === "ul")
    return (
      <ul>
        {block.items.map((item) => (
          <li key={item}>
            <Rich text={item} />
          </li>
        ))}
      </ul>
    );
  if (block.type === "keys")
    return (
      <aside className="bv-keys">
        <h2>{block.title}</h2>
        <ul>
          {block.items.map((item) => (
            <li key={item}>
              <Rich text={item} />
            </li>
          ))}
        </ul>
      </aside>
    );
  if (block.type === "note")
    return (
      <p className="bv-caution" id="hydroquinone-caution" role="note">
        <strong>یادداشت تحریریه: </strong>
        {block.text}
      </p>
    );
  if (block.type === "table")
    return (
      <div className="bv-table-wrap">
        <table>
          <thead>
            <tr>
              {block.headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell) => (
                  <td key={cell}>
                    <Rich text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (block.type === "faq")
    return (
      <div className="bv-faq">
        {block.items.map((item) => (
          <section key={item.q}>
            <h3>{item.q}</h3>
            <p>
              <Rich text={item.a} />
            </p>
          </section>
        ))}
      </div>
    );
  return (
    <p className="bv-disclaimer">
      <Rich text={block.text} />
    </p>
  );
}

export function BeautyArticleView({ article }: { article: BeautyArticle }) {
  return (
    <div className="bv" dir="rtl" lang="fa">
      <article className="bv-inner bv-article">
        <p className="bv-back">
          <Link href="/fa/beauty">بازگشت به مجله فارماوالت بیوتی</Link>
        </p>
        <header className="bv-article-head">
          <small>
            {article.category} · <time dateTime={article.date}>{article.dateFa}</time> · {article.author}
          </small>
          <h1>{mixed(article.title)}</h1>
          <p>{mixed(article.intro)}</p>
        </header>
        <div className="bv-article-photo">
          <Image src={`/beauty/${article.image}.webp`} width={508} height={508} unoptimized alt="" />
        </div>
        <div className="bv-article-body">
          {article.blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
          <section className="bv-refs" aria-labelledby="bv-refs">
            <h2 id="bv-refs">منابع</h2>
            <ol>
              {article.references.map((ref, i) => (
                <li key={ref} id={`ref-${i + 1}`} dir="auto">
                  {linkedRef(ref)}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </article>
    </div>
  );
}
