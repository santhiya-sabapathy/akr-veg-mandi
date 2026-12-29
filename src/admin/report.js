/** Sales figures. Only delivered orders count as sold; the date is the day they were marked delivered. */
export const profitOf = (o) => o.items.reduce((a, x) => a + x.q * (x.p - x.c), 0);

export const PERIODS = ["day", "week", "month", "year", "all"];
export function since(period, now = new Date()) {
  if (period === "all") return null;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "month") d.setDate(1);
  else if (period === "year") d.setMonth(0, 1);
  else d.setDate(d.getDate() - { day: 0, week: 6 }[period]);
  return d;
}

/** The same stretch of the period before: on the 10th of a month, the 1st to the 10th of last month. */
export function before(period, now = new Date()) {
  const start = since(period, now);
  if (!start) return null;
  const back = (d) => {
    const x = new Date(d);
    if (period === "day" || period === "week") x.setDate(x.getDate() - (period === "day" ? 1 : 7));
    else {
      const day = x.getDate();
      x.setDate(1);
      x.setMonth(x.getMonth() - (period === "month" ? 1 : 12));
      x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); // 31 March -> 28 February
    }
    return x;
  };
  return [back(start), back(now)];
}

const when = (o) => new Date(o.sold || o.d);

/** Sales over time for the chart: by hour, day or month. Times still to come are null. */
export function series(orders, period, locale, now = new Date()) {
  const sold = orders.filter((o) => o.st === "del");
  let start = since(period, now), unit = { day: "hour", week: "day", month: "day" }[period] || "month", n;
  if (!start) {
    const first = sold.reduce((a, o) => Math.min(a, when(o)), +now), d = new Date(first);
    start = new Date(d.getFullYear(), d.getMonth(), 1);
    n = Math.max(2, (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth() + 1);
    if (n === 2 && d.getMonth() === now.getMonth()) start.setMonth(start.getMonth() - 1); // one month alone makes no line
  } else n = { day: 24, week: 7, month: new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate(), year: 12 }[period];
  const at = (i) => (unit === "hour" ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), i) : unit === "day" ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + i) : new Date(start.getFullYear(), start.getMonth() + i, 1));
  const shape = { hour: [{ hour: "numeric" }, { hour: "numeric", day: "numeric", month: "short" }], day: [period === "week" ? { weekday: "short" } : { day: "numeric" }, { weekday: "short", day: "numeric", month: "short" }], month: [{ month: "short", ...(period === "all" && { year: "2-digit" }) }, { month: "long", year: "numeric" }] }[unit];
  const out = Array.from({ length: n }, (_, i) => {
    const d = at(i), later = d > now;
    return { label: d.toLocaleString(locale, shape[0]), full: d.toLocaleString(locale, shape[1]), sales: later ? null : 0, profit: 0, end: at(i + 1) };
  });
  for (const o of sold) {
    const d = when(o), p = d >= start && out.find((x) => d < x.end && x.sales !== null);
    if (!p) continue;
    p.sales += o.items.reduce((a, x) => a + x.q * x.p, 0);
    p.profit += profitOf(o);
  }
  return out;
}

export function report(orders, from, to) {
  const sold = orders.filter((o) => o.st === "del" && (!from || when(o) >= from) && (!to || when(o) <= to));
  const rows = new Map(), qty = {};
  for (const o of sold)
    for (const x of o.items) {
      const k = `${x.id}|${x.u}`, r = rows.get(k) || { k, id: x.id, n: x.n, u: x.u, q: 0, sales: 0, profit: 0 };
      r.q += x.q;
      r.sales += x.q * x.p;
      r.profit += x.q * (x.p - x.c);
      qty[x.u] = (qty[x.u] || 0) + x.q;
      rows.set(k, r);
    }
  const list = [...rows.values()].sort((a, b) => b.sales - a.sales);
  return { list, qty, count: sold.length, sales: list.reduce((a, r) => a + r.sales, 0), profit: list.reduce((a, r) => a + r.profit, 0) };
}
