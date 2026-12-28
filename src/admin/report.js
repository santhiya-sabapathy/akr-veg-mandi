/** Sales figures. Only delivered orders count as sold; the date is the day they were marked delivered. */
export const profitOf = (o) => o.items.reduce((a, x) => a + x.q * (x.p - x.c), 0);

export function since(period, now = new Date()) {
  if (period === "all") return null;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "month") d.setDate(1);
  else d.setDate(d.getDate() - { day: 0, week: 6 }[period]);
  return d;
}

export function report(orders, from) {
  const sold = orders.filter((o) => o.st === "del" && (!from || new Date(o.sold || o.d) >= from));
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
