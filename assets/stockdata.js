// Alphyx Insights — per-stock profiles for the stock page (demo data).
// stockProfile("NVDA") returns everything symbol.html renders. AVGO uses hand-written figures;
// every other stock's details are generated deterministically from its row in STOCKS (stocks.js),
// so a given ticker always shows the same numbers. Replace with a data provider when connected.

const STOCK_META = {
  AVGO: ["NASDAQ", "Semiconductors", "Palo Alto, CA", "~37,000", "Designs semiconductors and infrastructure software for data center, networking, broadband, storage and wireless markets."],
  NVDA: ["NASDAQ", "Semiconductors", "Santa Clara, CA", "~36,000", "Designs GPUs and accelerated computing platforms for data centers, gaming, professional visualization and autos."],
  ANET: ["NYSE", "Networking equipment", "Santa Clara, CA", "~4,400", "Builds high-speed data center and campus networking switches and the software that runs them."],
  MSFT: ["NASDAQ", "Software", "Redmond, WA", "~228,000", "Develops software, cloud services and devices, including Azure, Microsoft 365 and Windows."],
  AAPL: ["NASDAQ", "Consumer electronics", "Cupertino, CA", "~164,000", "Designs iPhone, Mac, iPad and wearables, and sells services including the App Store and iCloud."],
  AMD:  ["NASDAQ", "Semiconductors", "Santa Clara, CA", "~28,000", "Designs CPUs, GPUs and adaptive chips for data centers, PCs and gaming."],
  QCOM: ["NASDAQ", "Semiconductors", "San Diego, CA", "~49,000", "Develops wireless chips and licenses cellular technology for phones, cars and connected devices."],
  CRM:  ["NYSE", "Software", "San Francisco, CA", "~76,000", "Provides cloud customer-relationship software for sales, service, marketing and analytics."],
  PLTR: ["NASDAQ", "Software", "Denver, CO", "~4,000", "Builds data-integration and analytics software for governments and large companies."],
  GOOGL:["NASDAQ", "Internet services", "Mountain View, CA", "~183,000", "Operates Google Search, YouTube, Android and Google Cloud."],
  META: ["NASDAQ", "Internet services", "Menlo Park, CA", "~76,000", "Operates Facebook, Instagram, WhatsApp and Messenger, and develops AI and VR products."],
  NFLX: ["NASDAQ", "Entertainment", "Los Gatos, CA", "~14,000", "Runs a subscription streaming service for films and series in over 190 countries."],
  VZ:   ["NYSE", "Telecom services", "New York, NY", "~100,000", "Provides wireless, broadband and network services to consumers and businesses."],
  COST: ["NASDAQ", "Retail", "Issaquah, WA", "~330,000", "Operates membership warehouse clubs selling groceries and general merchandise."],
  TJX:  ["NYSE", "Retail", "Framingham, MA", "~350,000", "Runs off-price apparel and home stores including T.J. Maxx, Marshalls and HomeGoods."],
  TSLA: ["NASDAQ", "Automobiles", "Austin, TX", "~125,000", "Makes electric vehicles, battery storage and solar products."],
  RIVN: ["NASDAQ", "Automobiles", "Irvine, CA", "~15,000", "Makes electric pickups, SUVs and commercial delivery vans."],
  LULU: ["NASDAQ", "Apparel", "Vancouver, BC", "~39,000", "Designs and sells athletic apparel, footwear and accessories."],
  JPM:  ["NYSE", "Banks", "New York, NY", "~317,000", "Provides consumer banking, investment banking, asset management and payments."],
  V:    ["NYSE", "Payments", "San Francisco, CA", "~31,000", "Runs a global card payments network connecting banks, merchants and consumers."],
  SCHW: ["NYSE", "Brokerage", "Westlake, TX", "~32,000", "Provides brokerage, banking, wealth management and advisory services."],
  O:    ["NYSE", "REIT · Net lease", "San Diego, CA", "~470", "Owns single-tenant commercial properties under long-term net leases and pays monthly dividends."],
  VICI: ["NYSE", "REIT · Gaming", "New York, NY", "~30", "Owns casino, hotel and entertainment properties under long-term triple-net leases."],
  UNH:  ["NYSE", "Health insurance", "Minnetonka, MN", "~400,000", "Provides health insurance through UnitedHealthcare and health services through Optum."],
  LLY:  ["NYSE", "Pharmaceuticals", "Indianapolis, IN", "~47,000", "Develops medicines for diabetes, obesity, cancer, immunology and neuroscience."],
  MCK:  ["NYSE", "Healthcare distribution", "Irving, TX", "~45,000", "Distributes pharmaceuticals and medical supplies and provides healthcare technology."],
  ABBV: ["NYSE", "Pharmaceuticals", "North Chicago, IL", "~55,000", "Develops medicines in immunology, oncology, neuroscience and aesthetics."],
  XOM:  ["NYSE", "Oil and gas", "Spring, TX", "~61,000", "Explores for, produces and refines oil and natural gas, and makes chemicals."],
  CVX:  ["NYSE", "Oil and gas", "Houston, TX", "~45,000", "Produces oil and natural gas and refines and markets fuels worldwide."],
  CAT:  ["NYSE", "Machinery", "Irving, TX", "~112,000", "Makes construction and mining equipment, engines and turbines."],
  GE:   ["NYSE", "Aerospace", "Evendale, OH", "~53,000", "Designs and services jet engines and systems for commercial and military aircraft."],
  NEE:  ["NYSE", "Utilities", "Juno Beach, FL", "~17,000", "Owns Florida Power & Light and one of the largest renewable energy generators."],
};

// Known upcoming reports (match earnings.html): [label, when, EPS est, revenue est $B, implied move %]
const NEXT_REPORTS = {
  AVGO: ["Q4 FY26", "Thursday, Dec 3 · after close", 1.88, 17.4, 6.2],
  CRM:  ["Q3 FY27", "Tuesday, Dec 1 · after close", 2.44, 10.1, 6.8],
  COST: ["Q1 FY27", "Thursday, Dec 3 · after close", 4.27, 66.9, 3.4],
  LULU: ["Q3 FY26", "Thursday, Dec 3 · after close", 2.71, 2.48, 9.8],
};

// Sector baselines: price/sales, gross margin, net margin, fwd P/E median, beta, capex % of revenue, yield median
const SECTOR_BASE = {
  Technology:    { gm: 0.62, nm: 0.22, pe: 24.1, beta: 1.3, capex: 0.05, yld: 0.82 },
  Communication: { gm: 0.58, nm: 0.20, pe: 19.5, beta: 1.1, capex: 0.12, yld: 1.10 },
  Consumer:      { gm: 0.36, nm: 0.07, pe: 21.0, beta: 1.2, capex: 0.03, yld: 1.05 },
  Financials:    { gm: 0.60, nm: 0.28, pe: 14.2, beta: 1.1, capex: 0.02, yld: 2.10 },
  "Real Estate": { gm: 0.85, nm: 0.30, pe: 13.5, beta: 0.9, capex: 0.03, yld: 4.20 },
  Healthcare:    { gm: 0.45, nm: 0.12, pe: 17.8, beta: 0.7, capex: 0.03, yld: 1.60 },
  Energy:        { gm: 0.32, nm: 0.10, pe: 12.6, beta: 0.9, capex: 0.12, yld: 3.40 },
  Industrials:   { gm: 0.32, nm: 0.12, pe: 21.4, beta: 1.1, capex: 0.04, yld: 1.40 },
  Utilities:     { gm: 0.50, nm: 0.15, pe: 17.5, beta: 0.6, capex: 0.30, yld: 3.10 },
};
const PROF_MULT = { "A+": 1.6, A: 1.35, "A-": 1.2, "B+": 1.1, B: 1, "B-": 0.9, "C+": 0.8, C: 0.7, "C-": 0.6, "D+": 0.5, D: 0.4, "D-": 0.3, F: 0.2 };
const GROWTH_RATE = { "A+": 0.3, A: 0.22, "A-": 0.17, "B+": 0.13, B: 0.1, "B-": 0.08, "C+": 0.06, C: 0.045, "C-": 0.03, "D+": 0.02, D: 0, "D-": -0.02, F: -0.06 };
const GRADES = ["F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"];

function stockRng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  return { r, between: (a, b) => a + r() * (b - a), int: (a, b) => Math.floor(a + r() * (b - a + 1)) };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;
const shiftGrade = (g, d) => GRADES[clamp(GRADES.indexOf(g) + d, 0, 12)];
const fmtBig = (b) => (b >= 1000 ? `$${(b / 1000).toFixed(2)}T` : b >= 1 ? `$${b.toFixed(b >= 100 ? 0 : 1)}B` : `$${Math.round(b * 1000)}M`);
const usd2 = (v) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function stockProfile(sym) {
  sym = String(sym || "AVGO").toUpperCase();
  const st = STOCKS.find((x) => x.s === sym);
  if (!st) return null;
  const p = generateProfile(st);
  if (sym === "AVGO") Object.assign(p, AVGO_OVERRIDES);
  // Real figures from data/live (assets/live.js) replace demo ones wherever they exist
  return typeof LIVE !== "undefined" && LIVE ? LIVE.applyProfile(p) : p;
}

function generateProfile(st) {
  const R = stockRng(st.s + "-profile");
  const meta = STOCK_META[st.s] || ["NYSE", st.sec, "—", "—", ""];
  const base = SECTOR_BASE[st.sec] || SECTOR_BASE.Industrials;
  const [gG, gP, gV, gM, gR] = st.g;
  const growth = GROWTH_RATE[gG] + R.between(-0.02, 0.02);
  const chgAbs = st.px - st.px / (1 + st.chg / 100);
  const shares = st.cap / st.px; // billions of shares

  // ── Earnings power ──
  const peTTM = st.pe ? st.pe * R.between(1.08, 1.4) : null;
  const epsTTM = st.pe ? st.px / peTTM : -st.px * R.between(0.2, 0.35);
  const niTTM = epsTTM * shares;
  const margin = st.pe ? base.nm * PROF_MULT[gP] : -0.6;
  const revTTM = st.pe ? niTTM / margin : st.cap / 3;
  const gm = clamp(base.gm * (0.85 + PROF_MULT[gP] * 0.12), 0.08, 0.92);

  // ── Financial history (calendar years) ──
  const cols = ["2022", "2023", "2024", "2025", "TTM"];
  const rev = [revTTM];
  for (let i = 0; i < 4; i++) rev.unshift(rev[0] / (1 + (i === 0 ? growth * 0.3 : growth + R.between(-0.04, 0.04))));
  const ni = rev.map((v, i) => (i === 4 ? niTTM : v * margin * R.between(0.82, 1.12)));
  const gp = rev.map((v) => v * gm * R.between(0.97, 1.03));
  const oi = ni.map((v) => (v > 0 ? v * R.between(1.15, 1.35) : v * 0.9));
  const eps = ni.map((v) => v / shares);
  const fin = st.sec === "Financials";
  const assets = rev.map((v) => v * (fin ? 14 : st.sec === "Real Estate" ? 9 : 1.6) * R.between(0.9, 1.1));
  const cash = assets.map((v) => v * R.between(0.05, 0.12));
  const debt = assets.map((v) => v * (fin ? 0.1 : st.sec === "Real Estate" || st.sec === "Utilities" ? 0.45 : 0.25) * R.between(0.8, 1.2));
  const equity = assets.map((v) => v * (fin ? 0.09 : 0.38) * R.between(0.85, 1.15));
  const ocf = ni.map((v, i) => (v > 0 ? v * R.between(1.15, 1.45) : v * 0.7));
  const capex = rev.map((v) => -v * base.capex * R.between(0.8, 1.2));
  const fcf = ocf.map((v, i) => v + capex[i]);
  const divPaid = cols.map((_, i) => -(st.cap * st.yld / 100) / Math.pow(1 + Math.max(growth, 0.02), 4 - i));
  const buyback = ni.map((v) => (v > 0 ? -v * R.between(0.15, 0.45) : 0));
  const finRows = {
    income: [["Revenue", rev, "b"], ["Gross profit", gp], ["Gross margin", gp.map((v, i) => (v / rev[i]) * 100), "pct"], ["Operating income", oi], ["Net income", ni, "b"], ["EPS (diluted)", eps, "eps"]],
    balance: [["Cash and equivalents", cash], ["Total assets", assets, "b"], ["Total debt", debt], ["Shareholders' equity", equity, "b"], ["Debt / equity", debt.map((v, i) => v / equity[i]), "x"]],
    cash: [["Operating cash flow", ocf, "b"], ["Capital spending", capex], ["Free cash flow", fcf, "b"], ["Dividends paid", divPaid], ["Share buybacks", buyback]],
  };
  // last 5 quarters, rising toward the TTM total
  const qg = growth / 4, qBase = revTTM / [0, 1, 2, 3].reduce((a, k) => a + Math.pow(1 + qg, k), 0);
  const qRev = [-1, 0, 1, 2, 3].map((k) => qBase * Math.pow(1 + qg, k));
  const qNi = qRev.map((v) => v * (niTTM / revTTM) * R.between(0.9, 1.1));
  const qtr = { cols: ["Q3 2025", "Q4 2025", "Q1 2026", "Q2 2026", "Q3 2026"], rev: qRev, ni: qNi };

  // ── Earnings history (8 quarters) ──
  const qLabels = ["Q4 2024", "Q1 2025", "Q2 2025", "Q3 2025", "Q4 2025", "Q1 2026", "Q2 2026", "Q3 2026"];
  const revBias = (GRADES.indexOf(gR) - 6) * 0.005;
  let qEps = (epsTTM / 4) * (1 + qg * 1.5);
  let qr = qRev[4];
  const epsHist = [];
  for (let i = 7; i >= 0; i--) {
    const surprise = R.between(-0.035, 0.05) + revBias;
    const est = qEps / (1 + surprise);
    // results come out about a month after the quarter ends; Q4 reports early the next year
    const [qq, yy] = qLabels[i].split(" ");
    const mon = { Q1: "Apr", Q2: "Jul", Q3: "Oct", Q4: "Feb" }[qq];
    const year = qq === "Q4" ? +yy + 1 : +yy;
    epsHist.unshift([qLabels[i], `${mon} ${R.int(20, 30)}, ${year}`, r2(est), r2(qEps), qr, R.between(-1.2, 2.2), R.between(-8, 9)]);
    qEps /= 1 + qg + R.between(-0.03, 0.03);
    qr /= 1 + qg;
  }
  const beats = epsHist.filter((e) => e[3] >= e[2]).length;
  const known = NEXT_REPORTS[st.s];
  const nextQ = known
    ? { label: known[0], when: known[1], call: "Call at 5:00 PM ET.", eps: known[2], rev: known[3], move: known[4] }
    : { label: "Q4 2026", when: `${["Tuesday", "Wednesday", "Thursday"][R.int(0, 2)]}, ${["Jan", "Feb"][R.int(0, 1)]} ${R.int(20, 28)}, 2027 · estimated`, call: "Date not yet confirmed by the company.", eps: r2(epsHist[7][3] * (1 + qg)), rev: qRev[4] * (1 + qg), move: R.between(3, 10) };
  const ups = clamp(Math.round((GRADES.indexOf(gR) / 12) * 16 + R.between(-2, 2)), 0, 20);
  nextQ.up = ups; nextQ.down = clamp(Math.round(16 - ups + R.between(-2, 2)) / 2 | 0, 0, 12);

  // ── Ratings ──
  const analysts = clamp(st.score + R.between(-0.6, 0.35), 1, 5);
  const street = clamp(st.score * 0.55 + 1.75 + R.between(-0.2, 0.3), 1, 5);
  const nStreet = clamp(Math.round(Math.sqrt(st.cap) * 1.1 + R.between(4, 10)), 6, 58);
  const universe = { Technology: 210, Communication: 96, Consumer: 280, Financials: 240, "Real Estate": 150, Healthcare: 320, Energy: 110, Industrials: 260, Utilities: 62 }[st.sec] || 150;
  const rank = clamp(Math.round(((5 - st.score) / 4) * universe * 0.55 + R.between(0, 4)) + 1, 1, universe);
  const hist = [st.score];
  for (let i = 0; i < 11; i++) hist.unshift(clamp(hist[0] + R.between(-0.22, 0.2), 1.2, 5));
  const histMin = Math.min(...hist), histMax = Math.max(...hist);
  const sw = clamp(street - 1, 0, 4) / 4; // share skew toward buys
  const dist = [sw * sw * 0.7, sw * 0.45, (1 - sw) * 0.55 + 0.1, (1 - sw) * 0.25, (1 - sw) * (1 - sw) * 0.12];
  const dsum = dist.reduce((a, b) => a + b, 0);
  const counts = dist.map((d) => Math.round((d / dsum) * nStreet));
  counts[2] += nStreet - counts.reduce((a, b) => a + b, 0);
  const ptAvg = st.px * (1 + (street - 3) * 0.08 + R.between(-0.02, 0.04));
  const pt = { low: st.px * R.between(0.7, 0.88), avg: ptAvg, high: Math.max(ptAvg * 1.08, st.px * R.between(1.22, 1.48)) };
  const m3 = st.g.map((g) => shiftGrade(g, R.int(-1, 1)));
  const m6 = m3.map((g) => shiftGrade(g, R.int(-2, 1)));
  const pctl = st.g.map((g) => clamp(Math.round((GRADES.indexOf(g) / 12) * 92 + R.between(2, 8)), 3, 99));

  // ── Dividends ──
  let div = null;
  if (st.yld > 0) {
    const d = DIVIDENDS[st.s] || [R.int(8, 30), R.between(4, 15), R.int(1, 6), "A", `2027-0${R.int(1, 3)}-${String(R.int(10, 27)).padStart(2, "0")}`, "Quarterly"];
    const annual = (st.px * st.yld) / 100;
    const per = annual / (d[5] === "Monthly" ? 12 : 4);
    const yrs = d[2];
    const years = ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"];
    const g5 = Math.max(d[1], 1) / 100;
    const hv = years.map((_, i) => (9 - i < yrs + 1 ? annual / Math.pow(1 + g5, 9 - i) : 0));
    const exDate = new Date(d[4] + "T12:00:00");
    const fmtD = (dt) => dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const step = d[5] === "Monthly" ? 1 : 3;
    const pays = [];
    for (let i = 0; i < 6; i++) {
      const ex = new Date(exDate); ex.setMonth(ex.getMonth() - i * step);
      const pay = new Date(ex); pay.setDate(pay.getDate() + (d[5] === "Monthly" ? 14 : 10));
      const raised = i === (d[5] === "Monthly" ? 2 : 3) && d[1] > 0;
      pays.push([fmtD(ex), fmtD(pay), i > (d[5] === "Monthly" ? 2 : 3) ? per / (1 + g5) : per, i === 0 && ex > new Date("2026-11-30") ? "Declared" : raised ? `+${(g5 * 100).toFixed(1)}%` : "—"]);
    }
    div = { annual, yld: st.yld, payout: d[0], safety: d[3], g5: d[1], years: yrs, freq: d[5], ex: fmtD(exDate), hist: { lbl: years, v: hv }, pays, note: "Per-share amounts as paid" };
  }

  // ── Valuation ──
  const sMed = base.pe;
  const pe5 = st.pe ? st.pe * R.between(0.75, 1.25) : null;
  const revFwd = revTTM * (1 + growth);
  const ebitda = oi[4] * 1.25;
  const ratioGrade = (r, inverse) => { const x = inverse ? 1 / r : r; return x < 0.7 ? "A" : x < 0.85 ? "B+" : x < 1 ? "B" : x < 1.15 ? "C+" : x < 1.35 ? "C-" : x < 1.6 ? "D" : x < 2 ? "D-" : "F"; };
  const vrow = (name, v, med, avg, fmt, inverse) => {
    if (v == null || !isFinite(v) || v <= 0) return [name, "NM", fmt(med), "—", avg ? fmt(avg) : "—", "—"];
    const vs = (v / med - 1) * 100;
    return [name, fmt(v), fmt(med), `${vs >= 0 ? "+" : "−"}${Math.abs(vs).toFixed(0)}%`, avg ? fmt(avg) : "—", ratioGrade(v / med, inverse), inverse ? vs >= 0 : vs <= 0];
  };
  const xf = (v) => `${v.toFixed(1)}x`;
  const peg = st.pe && growth > 0.01 ? st.pe / (growth * 100) : null;
  const valRows = [
    vrow("P/E (forward)", st.pe, sMed, pe5, xf),
    vrow("P/E (TTM, GAAP)", peTTM, sMed * 1.2, pe5 ? pe5 * 1.25 : null, xf),
    vrow("PEG (forward)", peg, 1.8, peg ? peg * R.between(0.85, 1.2) : null, (v) => v.toFixed(2)),
    vrow("EV / Sales (forward)", (st.cap * 1.05) / revFwd, (sMed / 24.1) * 5.2 * (base.nm / 0.22), null, xf),
    vrow("EV / EBITDA (forward)", ebitda > 0 ? (st.cap * 1.05) / (ebitda * (1 + growth)) : null, sMed * 0.66, null, xf),
    vrow("Price / Free cash flow", fcf[4] > 0 ? st.cap / fcf[4] : null, sMed * 1.25, null, xf),
    st.yld > 0 ? vrow("Dividend yield", st.yld, base.yld, st.yld * R.between(0.8, 1.3), (v) => `${v.toFixed(2)}%`, true) : ["Dividend yield", "—", `${base.yld.toFixed(2)}%`, "—", "—", "—"],
  ];
  const premium = st.pe ? (st.pe / sMed - 1) * 100 : null;
  const vs5 = st.pe ? (st.pe / pe5 - 1) * 100 : null;
  const valText = st.pe
    ? `${st.s} trades at <b>${st.pe.toFixed(1)}x</b> forward earnings, a <b>${Math.abs(premium).toFixed(0)}% ${premium >= 0 ? "premium" : "discount"}</b> to the ${st.sec.toLowerCase()} median and <b>${Math.abs(vs5).toFixed(0)}% ${vs5 >= 0 ? "above" : "below"}</b> its own 5-year average. The grade reflects price only; it says nothing about whether the business justifies it.`
    : `${st.s} isn't profitable yet, so earnings multiples don't apply. The grade leans on sales and cash-flow measures instead, which are less reliable for a company still losing money.`;

  // ── Analysis, news, peers ──
  const stance = st.score >= 3.5 ? "bull" : st.score >= 2.5 ? "neutral" : "bear";
  const nm = st.n.replace(/ (Inc\.|Corporation|Corp\.|Co\.|Companies|& Co\.|Technologies|Holdings)$/, "");
  const nBull = clamp(Math.round(st.score * 3 + R.between(-2, 2)), 0, 18), nBear = clamp(Math.round((5 - st.score) * 2.5 + R.between(-1, 1)), 0, 12), nNeu = R.int(1, 5);
  const authors = ["Mara Ellison, CFA", "Quiet Signal Capital", "Northgate Research", "Harbor Yield Partners", "Delta Ledger", "Alphyx Research"];
  const pick = () => authors[R.int(0, authors.length - 1)];
  const an = [
    { stance, tag: stance === "bull" ? "Long idea" : stance === "bear" ? "Short idea" : "Neutral", score: st.score, pro: true, title: `${nm}: what the market still isn't pricing in`, dek: `We rebuild the model from the segment level and compare our numbers with consensus for the next two years.` },
    { stance: "bull", tag: "Earnings recap", score: clamp(st.score + 0.3, 1, 5), title: `${nm} after the quarter: the number that mattered most`, dek: `Headline results were in line. The detail that changes our view sits further down the release.` },
    { stance: "neutral", tag: "Neutral", score: 3, title: `Good business, fair price: why we're waiting on ${st.s}`, dek: `Execution isn't the question. The valuation already reflects most of our base case.` },
    { stance: GRADES.indexOf(gV) <= 5 ? "bear" : "bull", tag: st.yld > 1 ? "Dividends" : "Valuation", score: clamp(st.score - 0.4, 1, 5), title: st.yld > 1 ? `Stress-testing ${nm}'s dividend in a downturn` : `${st.s} on a reverse-DCF: what growth the price implies`, dek: st.yld > 1 ? `Free cash flow covers the payout today. We run three downside cases to see how long that lasts.` : `We back out the growth rate the current price requires and compare it with history.` },
    { stance: "bear", tag: "Short idea", score: clamp(st.score - 1.6, 1, 5), title: `The risk in ${nm} that the bulls aren't modeling`, dek: `Concentration, competition and a long run of easy comparisons. We lay out the bear case in full.` },
  ].map((a, i) => ({ ...a, author: pick(), when: ["Today", "2d ago", "4d ago", "1w ago", "2w ago"][i], comments: R.int(12, 220), thumb: `${st.s.toLowerCase()}-a${i}`, dir: a.stance === "bear" ? "down" : "up" }));
  const news = [
    ["Today", `${st.s} ${st.chg >= 0 ? "rises" : "slips"} with ${st.sec.toLowerCase()} stocks in midday trading`, "Markets"],
    ["Nov 26", `${nm} sets date for next quarterly results`, "Earnings", "Press release"],
    ["Nov 19", `Analyst updates price target on ${st.s}, keeps rating`, "Ratings"],
    ["Nov 12", `Director sells shares under pre-arranged trading plan`, "Insider"],
    ["Nov 4", `${nm} announces executive appointment`, "Company", "Press release"],
    ["Oct 28", `${st.sec} sector rotation: where institutional money moved last month`, "Funds"],
  ];
  const peers = STOCKS.filter((x) => x.sec === st.sec && x.s !== st.s).sort((a, b) => b.cap - a.cap).slice(0, 4);

  return {
    s: st.s, n: st.n, sec: st.sec, ind: meta[1], exch: meta[0], px: st.px, chg: st.chg, chgAbs, cap: st.cap,
    stats: [
      ["Market cap", fmtBig(st.cap)], ["P/E (FWD)", st.pe ? `${st.pe.toFixed(1)}x` : "NM"],
      ["EPS (TTM)", `${epsTTM < 0 ? "−" : ""}$${Math.abs(epsTTM).toFixed(2)}`], ["Div. yield (FWD)", st.yld ? `${st.yld.toFixed(2)}%` : "—"],
      ["Day range", `${usd2(st.px * R.between(0.982, 0.995))} – ${usd2(st.px * R.between(1.003, 1.015))}`],
      ["52W range", `${usd2(st.px * R.between(0.58, 0.82))} – ${usd2(st.px * R.between(1.02, 1.22))}`],
      ["Volume / Avg.", (() => { const a = clamp(Math.sqrt(st.cap) * R.between(0.6, 1.6), 0.8, 120); return `${(a * R.between(0.6, 1.2)).toFixed(1)}M / ${a.toFixed(1)}M`; })()],
      ["Beta (5Y)", (base.beta * R.between(0.75, 1.3)).toFixed(2)],
    ],
    ratings: {
      quant: [st.score, `Quant model · ranked ${rank} of ${universe} in ${st.sec}`],
      analysts: [analysts, `Average of ${nBull + nNeu + nBear} contributor ratings, last 90 days`],
      street: [street, `Consensus of ${nStreet} sell-side analysts`],
    },
    grades: { now: st.g, m3, m6, pctl, universe },
    hist, histNote: `${ratingLabel(st.score)[0]} now · 12-month range ${histMin.toFixed(2)} – ${histMax.toFixed(2)}`,
    dist: counts, nStreet, pt,
    fin: { cols, rows: finRows, unit: "All figures in USD billions except per-share. Calendar years." }, qtr,
    eps: epsHist, beats, next: nextQ,
    div,
    val: { grade: gV, text: valText, rows: valRows, pe: st.pe, pe5: pe5 || 0, sector: st.sec },
    an: { items: an, bull: nBull, neutral: nNeu, bear: nBear, avg: analysts },
    news, peers,
    about: { desc: meta[4], hq: meta[2], emp: meta[3] },
  };
}

// AVGO keeps the hand-written figures used across the site
const AVGO_OVERRIDES = {
  ind: "Semiconductors", exch: "NASDAQ", chgAbs: 5.63,
  stats: [["Market cap", "$1.49T"], ["P/E (FWD)", "34.6x"], ["EPS (TTM)", "$6.12"], ["Div. yield (FWD)", "0.74%"], ["Day range", "$312.40 – $320.15"], ["52W range", "$171.20 – $331.08"], ["Volume / Avg.", "14.2M / 21.8M"], ["Beta (5Y)", "1.14"]],
  ratings: { quant: [4.82, "Quant model · ranked 3 of 64 in Semiconductors"], analysts: [4.21, "Average of 18 contributor ratings, last 90 days"], street: [4.55, "Consensus of 36 sell-side analysts"] },
  grades: { now: ["A", "A+", "D+", "A-", "B+"], m3: ["A-", "A+", "C-", "B+", "A-"], m6: ["B+", "A", "C", "C+", "B"], pctl: [91, 98, 28, 86, 74], universe: 64 },
  hist: [3.94, 4.02, 4.11, 3.98, 4.20, 4.38, 4.52, 4.61, 4.70, 4.66, 4.88, 4.82], histNote: "Strong Buy since Jun 2026 · 12-month range 3.94 – 4.88",
  dist: [22, 10, 4, 0, 0], nStreet: 36, pt: { low: 270, avg: 362.4, high: 430 },
  fin: {
    cols: ["FY22", "FY23", "FY24", "FY25", "TTM"], unit: "All figures in USD billions except per-share. Fiscal year ends early November.",
    rows: {
      income: [["Revenue", [33.2, 35.8, 51.6, 63.1, 68.4], "b"], ["Gross profit", [22.1, 24.7, 32.5, 42.6, 47.2]], ["Gross margin", [66.6, 69.0, 63.0, 67.5, 69.0], "pct"], ["Operating income", [14.2, 16.2, 13.5, 25.5, 29.0]], ["Net income", [11.5, 14.1, 5.9, 23.1, 29.9], "b"], ["EPS (diluted)", [2.65, 3.30, 1.23, 4.77, 6.12], "eps"]],
      balance: [["Cash and equivalents", [12.4, 14.2, 9.3, 10.7, 12.1]], ["Total assets", [73.2, 72.9, 165.6, 171.0, 174.2], "b"], ["Total debt", [39.5, 39.2, 67.6, 62.4, 58.9]], ["Shareholders' equity", [22.7, 24.0, 67.7, 78.3, 84.5], "b"], ["Debt / equity", [1.74, 1.63, 1.0, 0.8, 0.7], "x"]],
      cash: [["Operating cash flow", [16.7, 18.1, 19.9, 27.4, 29.9], "b"], ["Capital spending", [-0.42, -0.45, -0.55, -0.62, -0.66]], ["Free cash flow", [16.3, 17.6, 19.4, 26.8, 29.2], "b"], ["Dividends paid", [-7.0, -7.6, -9.8, -11.1, -11.5]], ["Share buybacks", [-7.3, -7.5, -7.2, -4.9, -5.6]]],
    },
  },
  qtr: { cols: ["Q3 FY25", "Q4 FY25", "Q1 FY26", "Q2 FY26", "Q3 FY26"], rev: [15.9, 16.4, 16.5, 17.1, 18.4], ni: [6.4, 7.0, 7.1, 7.6, 8.2] },
  eps: [
    ["Q4 FY24", "Dec 12, 2024", 1.10, 1.12, 14.1, 0.6, -4.1], ["Q1 FY25", "Mar 6, 2025", 1.15, 1.19, 14.9, 1.2, 8.6],
    ["Q2 FY25", "Jun 12, 2025", 1.22, 1.25, 15.0, 0.3, 1.8], ["Q3 FY25", "Sep 4, 2025", 1.30, 1.34, 15.9, 0.9, -3.6],
    ["Q4 FY25", "Dec 11, 2025", 1.39, 1.42, 16.4, 0.8, 6.3], ["Q1 FY26", "Mar 5, 2026", 1.49, 1.47, 16.5, -0.4, -7.2],
    ["Q2 FY26", "Jun 11, 2026", 1.58, 1.63, 17.1, 1.1, 2.4], ["Q3 FY26", "Sep 3, 2026", 1.71, 1.79, 18.4, 2.0, 9.1],
  ],
  beats: 7,
  next: { label: "Q4 FY26", when: "Thursday, Dec 3 · after close", call: "Call at 5:00 PM ET.", eps: 1.88, rev: 17.4, move: 6.2, up: 14, down: 2 },
  div: {
    annual: 2.36, yld: 0.74, payout: 41, safety: "A-", g5: 14.9, years: 15, freq: "Quarterly", ex: "Dec 22, 2026",
    hist: { lbl: ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"], v: [0.51, 0.66, 0.84, 1.02, 1.18, 1.38, 1.62, 1.86, 2.17, 2.36] },
    pays: [["Dec 22, 2026", "Dec 31, 2026", 0.59, "Declared"], ["Sep 21, 2026", "Sep 30, 2026", 0.59, "—"], ["Jun 22, 2026", "Jun 30, 2026", 0.59, "—"], ["Mar 23, 2026", "Mar 31, 2026", 0.59, "—"], ["Dec 22, 2025", "Dec 31, 2025", 0.59, "+12.4%"], ["Sep 22, 2025", "Sep 30, 2025", 0.525, "—"]],
    note: "Adjusted for the 2024 10-for-1 split",
  },
  val: {
    grade: "D+", pe: 34.6, pe5: 26.8, sector: "Semiconductors",
    text: "AVGO trades at <b>34.6x</b> forward earnings, a <b>44% premium</b> to the semiconductor median and <b>29% above</b> its own 5-year average. The grade reflects price only; it says nothing about whether the growth justifies it.",
    rows: [
      ["P/E (forward)", "34.6x", "24.1x", "+44%", "26.8x", "D"], ["P/E (TTM, GAAP)", "52.1x", "29.4x", "+77%", "38.2x", "D-"],
      ["PEG (forward)", "1.42", "1.81", "−22%", "1.65", "B", true], ["EV / Sales (forward)", "18.9x", "5.2x", "+263%", "12.4x", "F"],
      ["EV / EBITDA (forward)", "28.4x", "16.0x", "+78%", "20.1x", "D"], ["Price / Free cash flow", "51.0x", "30.2x", "+69%", "32.5x", "D+"],
      ["Dividend yield", "0.74%", "0.82%", "−10%", "1.6%", "C"],
    ],
  },
  an: {
    bull: 14, neutral: 3, bear: 1, avg: 4.21,
    items: [
      { stance: "bull", tag: "Long idea", score: 4.82, pro: true, title: "The margin story Wall Street is missing in this chip supplier", dek: "Gross margin has expanded four straight quarters while consensus models still assume mean reversion.", author: "Mara Ellison, CFA", when: "Today", comments: 212, thumb: "avgo-a1", dir: "up" },
      { stance: "bull", tag: "Earnings preview", score: 4.82, title: "The AI revenue line is the only number that matters Thursday. Here is our bar", dek: "Guidance for AI semiconductor revenue has beaten consensus for five quarters. We set out what would break the streak.", author: "Quiet Signal Capital", when: "Yesterday", comments: 64, thumb: "avgo-p", dir: "up" },
      { stance: "bull", tag: "Long idea", score: 4.1, title: "Custom silicon: sizing the next three years of hyperscaler demand", dek: "We build a bottom-up model of accelerator demand across the four largest cloud buyers.", author: "Quiet Signal Capital", when: "2d ago", comments: 87, thumb: "avgo-a2", dir: "up" },
      { stance: "neutral", tag: "Neutral", score: 3.0, title: "Great business, full price: why we are waiting for a better entry", dek: "Execution is not the question. The multiple already discounts most of our base case.", author: "Delta Ledger", when: "4d ago", comments: 156, thumb: "avgo-a3", dir: "down" },
      { stance: "bull", tag: "Long idea", score: 4.0, title: "The software segment is the ballast nobody prices in", dek: "Infrastructure software now throws off more than 40% of operating profit with little cyclicality.", author: "Northgate Research", when: "1w ago", comments: 41, thumb: "avgo-a4", dir: "up" },
      { stance: "bear", tag: "Short idea", score: 2.0, title: "Customer concentration is the risk hiding in the AI growth number", dek: "Three buyers account for most AI revenue. If one shifts to an in-house design team, the forecast resets.", author: "Delta Ledger", when: "2w ago", comments: 203, thumb: "avgo-a5", dir: "down" },
    ],
  },
  news: [
    ["Today", "Chip stocks extend gains as cloud spending outlook firms", "Markets"],
    ["Nov 27", "Company sets date for fiscal fourth-quarter results", "Earnings", "Press release"],
    ["Nov 24", "Networking unit announces next-generation switch silicon", "Product", "Press release"],
    ["Nov 20", "Semiconductor ETFs see record weekly inflows", "Funds"],
    ["Nov 17", "Analyst lifts price target ahead of earnings, citing AI backlog", "Ratings"],
    ["Nov 12", "Director sells shares under pre-arranged trading plan", "Insider"],
  ],
  about: { desc: "Designs semiconductors and infrastructure software for data center, networking, broadband, storage and wireless markets.", hq: "Palo Alto, CA", emp: "~37,000" },
};
