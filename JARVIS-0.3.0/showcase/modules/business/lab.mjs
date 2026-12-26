// @ts-nocheck
/** Simulated planning. No payment, contract or purchase leaves this module. */

export function projectCash({ start = 0, monthlyRevenue = 0, monthlyCost = 0, months = 6, growth = 0 }) {
  const count = Math.max(1, Math.min(36, Math.round(Number(months) || 1)));
  let cash = Number(start) || 0;
  let revenue = Number(monthlyRevenue) || 0;
  const series = [];
  for (let month = 1; month <= count; month += 1) {
    const net = round(revenue - Number(monthlyCost || 0));
    cash = round(cash + net);
    series.push({ month, revenue: round(revenue), cost: round(Number(monthlyCost) || 0), net, cash });
    revenue = round(revenue * (1 + Number(growth || 0)));
  }
  return { series, end: cash, simulated: true };
}

export function analytics(orders = []) {
  const bySku = {};
  let revenue = 0;
  let units = 0;
  for (const order of orders) {
    const sku = order.sku ?? "unknown";
    const row = bySku[sku] ?? { sku, units: 0, total: 0 };
    row.units += Number(order.units) || 0;
    row.total = round(row.total + (Number(order.total) || 0));
    bySku[sku] = row;
    revenue = round(revenue + (Number(order.total) || 0));
    units += Number(order.units) || 0;
  }
  const ranked = Object.values(bySku).sort((a, b) => b.total - a.total);
  return { revenue, units, orders: orders.length, top: ranked[0] ?? null, bySku: ranked, simulated: true };
}

export function runAgent(role, facts = {}) {
  const name = String(facts.name ?? "The venture");
  const offer = String(facts.offer ?? "a product");
  if (role === "researcher") {
    return {
      role, simulated: true,
      questions: [`Who already sells ${offer}?`, "Which claim can be checked from a public page?", "What would change the price?"],
    };
  }
  if (role === "marketer") {
    return { role, simulated: true, headline: `${name}: ${offer}`, post: `${name} is for people who want ${offer} without the noise.` };
  }
  return {
    role: "planner",
    simulated: true,
    sections: [
      { title: "Offer", body: `${name} sells ${offer}.` },
      { title: "Money", body: "Keep one month of fixed costs in cash. This is a simulation." },
      { title: "Stop", body: "No live payment, contract or purchase runs from an agent." },
    ],
  };
}

function round(value) {
  return Math.round(Number(value) * 100) / 100;
}
