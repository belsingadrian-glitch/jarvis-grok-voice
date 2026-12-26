// @ts-nocheck
/** Planning math and a sandbox. Live charges stay blocked until a person and a guardian allow them. */

export function margin({ price, cost }) {
  const p = Number(price);
  const c = Number(cost);
  if (!(p > 0)) throw new Error("Price must be above zero.");
  const gross = p - c;
  return { gross: round(gross), percent: round((gross / p) * 100) };
}

export function breakEven({ fixed, price, cost }) {
  const contribution = Number(price) - Number(cost);
  if (!(contribution > 0)) throw new Error("Price has to clear the unit cost.");
  const units = Math.ceil(Number(fixed) / contribution);
  return { units, contribution: round(contribution), revenue: round(units * Number(price)) };
}

export function vat({ net, rate = 0.25 }) {
  const base = Number(net);
  const tax = base * Number(rate);
  return { net: round(base), vat: round(tax), gross: round(base + tax), rate: Number(rate) };
}

export function cashflow(rows) {
  let balance = 0;
  const lines = rows.map((row) => {
    balance += Number(row.amount);
    return { label: row.label, amount: Number(row.amount), balance: round(balance) };
  });
  return { lines, end: round(balance) };
}

export function scoreSuppliers(list) {
  return [...list]
    .map((item) => {
      const score = round(item.price * 0.45 + item.days * 8 + (5 - item.quality) * 12);
      return { ...item, score };
    })
    .sort((a, b) => a.score - b.score);
}

export function planOutline({ name, offer, customer }) {
  return {
    name,
    sections: [
      { id: "offer", title: "Offer", body: `${name} sells ${offer}.` },
      { id: "customer", title: "Customer", body: `The first customer is ${customer}.` },
      { id: "money", title: "Money", body: "Price above unit cost. Keep a cash buffer for one month of fixed costs." },
      { id: "risk", title: "Risk", body: "No live payment, contract or purchase runs without a person and a guardian." },
    ],
  };
}

export function storefront({ name, products }) {
  return {
    name,
    products: products.map((item) => ({ ...item, price: Number(item.price) })),
    preview: true,
  };
}

export function marketingDraft({ name, offer, tone = "calm" }) {
  const voice = tone === "bold" ? "Direct." : "Quiet and specific.";
  return {
    headline: `${name}: ${offer}`,
    post: `${voice} ${name} is for people who want ${offer} without the noise.`,
    subject: `${name} — ${offer}`,
  };
}

export function emptySandbox() {
  return { sku: {}, orders: [], cash: 0 };
}

export function stock(sandbox, sku, units, cost) {
  const next = { ...sandbox, sku: { ...sandbox.sku } };
  const row = next.sku[sku] ?? { units: 0, cost: 0 };
  const added = Number(units);
  next.sku[sku] = { units: row.units + added, cost: Number(cost ?? row.cost) };
  return next;
}

/**
 * settle: "sandbox" records a pretend order.
 * settle: "live" is refused unless auth.human and auth.guardian are both true.
 * This module never calls a payment provider.
 */
export function placeOrder(sandbox, order, auth = {}) {
  if (order.settle === "live" && !(auth.human && auth.guardian)) {
    return { ok: false, reason: "authorization", sandbox, message: "A person and a guardian must allow a real charge." };
  }
  const row = sandbox.sku[order.sku];
  if (!row || row.units < order.units) return { ok: false, reason: "stock", sandbox, message: "Not enough units in the sandbox." };
  const sku = { ...sandbox.sku, [order.sku]: { ...row, units: row.units - order.units } };
  const total = round(order.units * row.cost);
  const placed = { id: sandbox.orders.length + 1, sku: order.sku, units: order.units, total, settle: order.settle === "live" ? "live-authorized" : "sandbox" };
  return {
    ok: true,
    sandbox: { sku, orders: [...sandbox.orders, placed], cash: round(sandbox.cash + total) },
    order: placed,
  };
}

export function researchBrief({ product, region }) {
  return {
    product,
    region,
    questions: [
      `Who already sells ${product} in ${region}?`,
      "What does a buyer compare: price, lead time, or proof?",
      "Which supplier claim can be checked from a public page?",
    ],
    note: "This is a brief, not a live market feed.",
  };
}

function round(n) {
  return Math.round(Number(n) * 100) / 100;
}
