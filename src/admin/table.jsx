import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useSaved } from "../hooks/useSaved";
import { fill } from "../i18n/translations";
import { useA } from "./forms";

export const NUM = "text-right tabular-nums";
export const ICON = "grid size-10 shrink-0 place-items-center rounded-lg";

/** 1 … 4 5 6 … 15: the first, the last and those around the open page; 0 stands for a gap. */
export function pageList(pages, now) {
  const near = [1, now - 1, now, now + 1, pages];
  if (now <= 3) near.push(2, 3, 4);
  if (now >= pages - 2) near.push(pages - 1, pages - 2, pages - 3);
  const show = [...new Set(near)].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return show.flatMap((n, i) => {
    const gap = n - (show[i - 1] ?? 0);
    return gap === 2 ? [n - 1, n] : gap > 2 ? [0, n] : [n];
  });
}

/** Splits rows into pages. Returns the open page's rows, a ref for the list's top, and the bar to go below it. */
export function usePages(rows, sizes, key) {
  const [saved, setSaved] = useSaved(key, String(sizes[0]));
  const [page, setPage] = useState(1);
  const top = useRef(null);
  const size = sizes.includes(+saved) ? +saved : sizes[0];
  const pages = Math.max(1, Math.ceil(rows.length / size)), now = Math.min(page, pages); // the last page may vanish after a delete
  const go = (n) => {
    setPage(n);
    if (top.current?.getBoundingClientRect().top < 80) top.current.scrollIntoView({ block: "start" });
  };
  const from = (now - 1) * size;
  const bar = rows.length > sizes[0] && <Pager {...{ pages, now, go, size, sizes, from, count: rows.length }} onSize={(n) => (setSaved(String(n)), setPage(Math.floor(from / n) + 1))} />;
  return { shown: rows.slice(from, from + size), top, bar, first: () => setPage(1) };
}

function Pager({ pages, now, go, size, sizes, from, count, onSize }) {
  const a = useA();
  const box = "grid min-h-10 min-w-10 place-items-center rounded-lg px-2 tabular-nums";
  const step = (n, label, Icon) => <button onClick={() => go(n)} disabled={n < 1 || n > pages} aria-label={label} title={label} className={`${box} border border-forest/20 hover:bg-forest/5 disabled:opacity-40`}><Icon size={19} aria-hidden /></button>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-forest">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">{a("perPage")}<select value={size} onChange={(e) => onSize(+e.target.value)} className="field market-select min-h-10! w-auto! rounded-lg! py-1! pr-9! pl-3!">{sizes.map((n) => <option key={n}>{n}</option>)}</select></label>
        <p role="status" className="tabular-nums">{fill(a("range"), { a: from + 1, b: Math.min(from + size, count), n: count })}</p>
      </div>
      {pages > 1 && (
        <nav aria-label={a("pages")}>
          <ul className="flex flex-wrap items-center gap-1">
            <li>{step(now - 1, a("prev"), ChevronLeft)}</li>
            {pageList(pages, now).map((n, i) => <li key={n || "gap" + i}>{n ? <button onClick={() => go(n)} aria-label={fill(a("pageN"), { n })} aria-current={n === now ? "page" : undefined} className={`${box} ${n === now ? "bg-primary font-semibold text-white" : "hover:bg-forest/5"}`}>{n}</button> : <span className="px-1">…</span>}</li>)}
            <li>{step(now + 1, a("next"), ChevronRight)}</li>
          </ul>
        </nav>
      )}
    </div>
  );
}

/**
 * cols: { h: heading, cell: (row) => content, sort?: (row) => value, c?: classes }; the first names the row.
 * tint(row) marks the ones to notice. Where it is too narrow for columns, each row becomes a card (.data-table in index.css).
 */
export default function DataTable({ label, cols, rows, tint }) {
  const { lang } = useLang();
  const [by, setBy] = useState(null); // { i: column, up }
  const value = by && cols[by.i].sort;
  const sorted = value ? [...rows].sort((x, y) => {
    const [p, q] = [value(x), value(y)];
    return (typeof p === "string" ? p.localeCompare(q, lang) : p - q) * (by.up ? 1 : -1);
  }) : rows;
  const { shown, top, bar, first } = usePages(sorted, [10, 25, 50], "akrAdminRows");
  const sortBy = (i) => {
    setBy(by?.i !== i ? { i, up: true } : by.up ? { i, up: false } : null); // up, down, then the usual order
    first();
  };
  return (
    <div ref={top} className="grid scroll-mt-20 grid-cols-1 gap-4">
      <div role="region" aria-label={label} tabIndex={0} className="data-table overflow-x-auto rounded-xl border border-forest/15 bg-white">
        {/* The roles keep it a table for screen readers when the rows are drawn as cards. */}
        <table role="table" aria-label={label} className="w-full text-left text-forest">
          <thead role="rowgroup">
            <tr role="row">
              {cols.map(({ h, sort, c }, i) => {
                const on = by?.i === i, Arrow = !on ? ArrowUpDown : by.up ? ArrowUp : ArrowDown;
                return (
                  <th key={h} role="columnheader" scope="col" aria-sort={on ? (by.up ? "ascending" : "descending") : undefined} className={c === NUM ? "text-right" : ""}>
                    {sort ? <button onClick={() => sortBy(i)} className={`inline-flex items-center gap-1 rounded hover:text-primary ${c === NUM ? "text-right" : "text-left"}`}>{h}<Arrow size={15} aria-hidden className={`shrink-0 ${on ? "text-primary" : "text-muted"}`} /></button> : h}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {shown.map((r) => (
              <tr key={r.id} role="row" className={tint?.(r) ? "bg-[#f0f9f1]" : ""}>
                {cols.map(({ h, cell, c = "" }, i) => (i ? <td key={h} role="cell" data-label={h} className={c}>{cell(r)}</td> : <th key={h} role="rowheader" scope="row" className="min-w-32 font-normal wrap-anywhere">{cell(r)}</th>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bar}
    </div>
  );
}
