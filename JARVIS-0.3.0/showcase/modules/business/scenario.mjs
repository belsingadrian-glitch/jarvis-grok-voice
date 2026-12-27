// @ts-nocheck
/** Virtual funds only. Checkout stays disabled. */

export function emptyScenario(name = "Scenario") {
  return {
    version: 1,
    name,
    simulated: true,
    checkout: "disabled",
    price: 100,
    unitCost: 40,
    shipping: 5,
    returnsRate: 0,
    feeRate: 0,
    taxRate: 0.25,
    advertising: 0,
    inventory: 10,
    units: 0,
    fixed: 0,
    months: 1,
  };
}

export function editScenario(scenario, patch) {
  const next = { ...scenario, ...patch, simulated: true, checkout: "disabled" };
  for (const key of ["price", "unitCost", "shipping", "returnsRate", "feeRate", "taxRate", "advertising", "inventory", "units", "fixed", "months"]) {
    if (key in patch) next[key] = Number(patch[key]) || 0;
  }
  next.returnsRate = clamp(next.returnsRate, 0, 1);
  next.feeRate = clamp(next.feeRate, 0, 1);
  next.taxRate = clamp(next.taxRate, 0, 1);
  next.months = Math.max(1, Math.round(next.months));
  return next;
}

export function explainScenario(scenario) {
  const price = scenario.price;
  const cost = scenario.unitCost;
  const markup = cost ? (price - cost) / cost : null;
  const margin = price ? (price - cost) / price : null;
  const netUnits = scenario.units * (1 - scenario.returnsRate);
  const revenue = netUnits * price * (1 - scenario.feeRate);
  const direct = netUnits * (cost + scenario.shipping);
  const tax = Math.max(0, revenue - direct) * scenario.taxRate;
  const profit = revenue - direct - scenario.advertising - scenario.fixed - tax;
  const months = [];
  let cash = 0;
  for (let month = 1; month <= scenario.months; month += 1) {
    cash = round(cash + profit);
    months.push({ month, units: round(netUnits), revenue: round(revenue), profit: round(profit), cash });
  }
  return {
    simulated: true,
    checkout: "disabled",
    hypothetical: true,
    markup: markup == null ? null : round(markup),
    margin: margin == null ? null : round(margin),
    profit: round(profit),
    negative: profit < 0,
    zeroSales: scenario.units === 0,
    months,
    formulas: [
      "markup = (price - unit cost) / unit cost",
      "margin = (price - unit cost) / price",
      "net units = units * (1 - returns rate)",
      "profit = net units * price * (1 - fee) - net units * (unit cost + shipping) - advertising - fixed - tax on positive margin",
    ],
    assumptions: {
      returnsRate: scenario.returnsRate,
      feeRate: scenario.feeRate,
      taxRate: scenario.taxRate,
      shipping: scenario.shipping,
      inventory: scenario.inventory,
    },
  };
}

export function compareSuppliers(list) {
  return [...list].map((item) => ({
    name: item.name,
    unitCost: item.unitCost,
    leadDays: item.leadDays,
    evidence: String(item.evidence ?? "No source attached."),
    score: (Number(item.unitCost) || 0) + (Number(item.leadDays) || 0),
  })).sort((a, b) => a.score - b.score);
}

export function draftStorefront(scenario) {
  return {
    name: scenario.name,
    checkout: "disabled",
    simulated: true,
    products: [{ sku: "draft", price: scenario.price, inventory: scenario.inventory }],
    note: "Checkout is disabled. This draft cannot take an order or a payment.",
  };
}

export function draftSupport(question) {
  return {
    simulated: true,
    reply: `Thanks for the note. This is a draft reply, not a sent message. You asked: ${String(question ?? "").slice(0, 180)}`,
  };
}

export function scenarioCsv(scenario) {
  const report = explainScenario(scenario);
  const lines = ["month,units,revenue,profit,cash", ...report.months.map((row) => `${row.month},${row.units},${row.revenue},${row.profit},${row.cash}`)];
  return lines.join("\n");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value) {
  return Math.round(value * 100) / 100;
}
