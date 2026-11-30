// Alphyx Insights — shared sample stock data and rating helpers
// Replace STOCKS with a feed from the data provider when one is connected.
// cap in $B · pe = forward P/E (null = not meaningful) · yld in % · score = Alphyx Rating 1–5
// g = factor grades [Growth, Profitability, Valuation, Momentum, Revisions]

const STOCKS = [
  { s: "AVGO", n: "Broadcom Inc.",            sec: "Technology",    px: 318.62, chg: 1.80,  cap: 1490, pe: 34.6, yld: 0.74, score: 4.82, g: ["A","A+","D+","A-","B+"] },
  { s: "NVDA", n: "NVIDIA Corporation",       sec: "Technology",    px: 184.20, chg: 1.92,  cap: 4480, pe: 31.2, yld: 0.02, score: 4.61, g: ["A+","A+","D","A","A-"] },
  { s: "ANET", n: "Arista Networks",          sec: "Technology",    px: 128.44, chg: 2.31,  cap: 161,  pe: 41.8, yld: 0,    score: 4.88, g: ["A","A+","C","A-","B+"] },
  { s: "MSFT", n: "Microsoft Corporation",    sec: "Technology",    px: 512.30, chg: 0.44,  cap: 3810, pe: 33.1, yld: 0.68, score: 4.12, g: ["B+","A+","D+","B","B"] },
  { s: "AAPL", n: "Apple Inc.",               sec: "Technology",    px: 236.51, chg: 0.28,  cap: 3520, pe: 30.4, yld: 0.44, score: 3.41, g: ["C+","A+","D","C+","C"] },
  { s: "AMD",  n: "Advanced Micro Devices",   sec: "Technology",    px: 162.90, chg: -0.66, cap: 264,  pe: 27.5, yld: 0,    score: 3.94, g: ["A-","B","C-","B-","B+"] },
  { s: "QCOM", n: "Qualcomm Inc.",            sec: "Technology",    px: 171.33, chg: -0.41, cap: 189,  pe: 14.1, yld: 2.08, score: 3.38, g: ["C","A","B","C","C+"] },
  { s: "CRM",  n: "Salesforce Inc.",          sec: "Technology",    px: 248.17, chg: -0.90, cap: 238,  pe: 22.6, yld: 0.67, score: 3.12, g: ["B-","A-","C+","D+","C"] },
  { s: "PLTR", n: "Palantir Technologies",    sec: "Technology",    px: 152.08, chg: 3.44,  cap: 359,  pe: 168,  yld: 0,    score: 3.55, g: ["A+","A-","F","A+","A"] },
  { s: "GOOGL",n: "Alphabet Inc.",            sec: "Communication", px: 214.86, chg: 0.71,  cap: 2610, pe: 22.3, yld: 0.39, score: 4.35, g: ["B+","A+","C+","A-","B+"] },
  { s: "META", n: "Meta Platforms",           sec: "Communication", px: 712.40, chg: 1.12,  cap: 1790, pe: 26.8, yld: 0.29, score: 4.21, g: ["A-","A+","C","B+","B"] },
  { s: "NFLX", n: "Netflix Inc.",             sec: "Communication", px: 1184.5, chg: -0.52, cap: 505,  pe: 39.4, yld: 0,    score: 3.82, g: ["B+","A","D","B","B-"] },
  { s: "VZ",   n: "Verizon Communications",   sec: "Communication", px: 42.18,  chg: 0.12,  cap: 178,  pe: 9.1,  yld: 6.41, score: 3.08, g: ["D+","B","A-","C","C"] },
  { s: "COST", n: "Costco Wholesale",         sec: "Consumer",      px: 948.20, chg: 0.40,  cap: 421,  pe: 49.7, yld: 0.55, score: 3.71, g: ["B","A-","F","B-","B"] },
  { s: "TJX",  n: "TJX Companies",            sec: "Consumer",      px: 131.07, chg: 0.84,  cap: 147,  pe: 28.9, yld: 1.24, score: 4.79, g: ["B","A","C+","A","A-"] },
  { s: "TSLA", n: "Tesla Inc.",               sec: "Consumer",      px: 341.67, chg: -1.35, cap: 1100, pe: 142,  yld: 0,    score: 2.71, g: ["C-","C","F","B","D"] },
  { s: "RIVN", n: "Rivian Automotive",        sec: "Consumer",      px: 13.42,  chg: -2.60, cap: 15,   pe: null, yld: 0,    score: 1.88, g: ["B","F","D","D-","D+"] },
  { s: "LULU", n: "Lululemon Athletica",      sec: "Consumer",      px: 182.33, chg: -1.04, cap: 22,   pe: 12.8, yld: 0,    score: 2.64, g: ["D","A","B+","F","D+"] },
  { s: "JPM",  n: "JPMorgan Chase & Co.",     sec: "Financials",    px: 298.14, chg: 0.36,  cap: 826,  pe: 14.6, yld: 1.88, score: 4.18, g: ["B","A-","B-","A-","B"] },
  { s: "V",    n: "Visa Inc.",                sec: "Financials",    px: 352.70, chg: 0.18,  cap: 682,  pe: 29.0, yld: 0.71, score: 3.66, g: ["B","A+","D+","C+","B-"] },
  { s: "SCHW", n: "Charles Schwab Corp.",     sec: "Financials",    px: 96.31,  chg: 1.07,  cap: 175,  pe: 19.2, yld: 1.12, score: 4.40, g: ["A-","A","C","A-","A"] },
  { s: "O",    n: "Realty Income Corp.",      sec: "Real Estate",   px: 58.44,  chg: 0.20,  cap: 53,   pe: 13.6, yld: 5.52, score: 3.02, g: ["C","B+","B-","C","C-"] },
  { s: "VICI", n: "VICI Properties",          sec: "Real Estate",   px: 32.90,  chg: 0.60,  cap: 35,   pe: 11.9, yld: 5.47, score: 3.35, g: ["C+","A","B","C+","C"] },
  { s: "UNH",  n: "UnitedHealth Group",       sec: "Healthcare",    px: 331.25, chg: -0.74, cap: 300,  pe: 18.4, yld: 2.66, score: 2.55, g: ["C","B+","B","F","D-"] },
  { s: "LLY",  n: "Eli Lilly and Co.",        sec: "Healthcare",    px: 842.10, chg: 0.92,  cap: 798,  pe: 36.2, yld: 0.71, score: 4.27, g: ["A+","A","D-","B+","A-"] },
  { s: "MCK",  n: "McKesson Corp.",           sec: "Healthcare",    px: 688.15, chg: -0.37, cap: 86,   pe: 17.5, yld: 0.41, score: 4.44, g: ["B+","A","B-","B","A"] },
  { s: "ABBV", n: "AbbVie Inc.",              sec: "Healthcare",    px: 214.32, chg: 0.15,  cap: 379,  pe: 16.1, yld: 3.06, score: 3.58, g: ["B-","A","C+","B-","C+"] },
  { s: "XOM",  n: "Exxon Mobil Corp.",        sec: "Energy",        px: 112.47, chg: -0.81, cap: 485,  pe: 14.9, yld: 3.52, score: 3.04, g: ["D+","A-","B-","C-","C"] },
  { s: "CVX",  n: "Chevron Corp.",            sec: "Energy",        px: 154.06, chg: -0.62, cap: 268,  pe: 15.8, yld: 4.44, score: 2.92, g: ["D","B+","B-","C-","D+"] },
  { s: "CAT",  n: "Caterpillar Inc.",         sec: "Industrials",   px: 452.88, chg: 0.95,  cap: 213,  pe: 21.7, yld: 1.33, score: 3.89, g: ["C+","A+","C","A-","B-"] },
  { s: "GE",   n: "GE Aerospace",             sec: "Industrials",   px: 284.66, chg: 1.38,  cap: 302,  pe: 46.3, yld: 0.51, score: 4.56, g: ["A","A-","D","A+","A"] },
  { s: "NEE",  n: "NextEra Energy",           sec: "Utilities",     px: 78.21,  chg: 0.27,  cap: 161,  pe: 20.4, yld: 2.91, score: 3.47, g: ["B-","B+","C","B","C+"] },
];

const GRADE_RANK = { "A+": 13, A: 12, "A-": 11, "B+": 10, B: 9, "B-": 8, "C+": 7, C: 6, "C-": 5, "D+": 4, D: 3, "D-": 2, F: 1 };
const FACTORS = ["Growth", "Profitability", "Valuation", "Momentum", "Revisions"];

function ratingLabel(score) {
  if (score >= 4.5) return ["Strong Buy", "r-strong-buy"];
  if (score >= 3.5) return ["Buy", "r-buy"];
  if (score >= 2.5) return ["Hold", "r-hold"];
  if (score >= 1.5) return ["Sell", "r-sell"];
  return ["Strong Sell", "r-strong-sell"];
}
function gradeClass(g) {
  const r = GRADE_RANK[g];
  return r >= 11 ? "g-a" : r <= 4 ? "g-d" : r <= 7 ? "g-c" : "";
}
const fmtCap = (b) => (b >= 1000 ? `$${(b / 1000).toFixed(2)}T` : `$${b.toFixed(b < 10 ? 1 : 0)}B`);
const fmtPx = (p) => `$${p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pretty = (g) => g.replace("-", "−");

// Dividend details: [payout % of earnings, 5-yr dividend growth % (CAGR), consecutive years of raises,
// safety grade, next ex-date, frequency]. Used by the dividends page and stock pages.
const DIVIDENDS = {
  VZ:   [58, 2.0, 20, "B",  "2027-01-09", "Quarterly"],
  O:    [76, 3.4, 31, "B",  "2026-12-01", "Monthly"],
  VICI: [72, 7.1, 7,  "B",  "2026-12-17", "Quarterly"],
  CVX:  [68, 6.2, 38, "B",  "2026-12-03", "Quarterly"],
  XOM:  [52, 3.1, 43, "A-", "2026-12-11", "Quarterly"],
  ABBV: [48, 6.0, 53, "B+", "2027-01-15", "Quarterly"],
  NEE:  [61, 10.1, 31, "B", "2026-12-04", "Quarterly"],
  UNH:  [39, 12.4, 16, "A-", "2026-12-08", "Quarterly"],
  QCOM: [33, 5.8, 22, "A",  "2026-12-04", "Quarterly"],
  JPM:  [27, 9.4, 15, "A",  "2027-01-06", "Quarterly"],
  CAT:  [29, 8.3, 32, "A",  "2027-01-20", "Quarterly"],
  TJX:  [33, 11.8, 28, "A", "2026-12-02", "Quarterly"],
  SCHW: [26, 14.1, 5,  "A-", "2027-02-12", "Quarterly"],
  AVGO: [41, 14.9, 15, "A-", "2026-12-22", "Quarterly"],
  V:    [22, 15.6, 17, "A+", "2027-02-09", "Quarterly"],
  LLY:  [31, 15.0, 11, "A", "2027-02-13", "Quarterly"],
  MSFT: [25, 10.2, 22, "A+", "2027-02-19", "Quarterly"],
  CRM:  [24, 0,   1,  "A",  "2026-12-17", "Quarterly"],
  COST: [27, 12.7, 21, "A+", "2027-01-30", "Quarterly"],
  AAPL: [15, 4.6, 14, "A+", "2027-02-09", "Quarterly"],
  GE:   [18, 0,   2,  "A-", "2027-01-08", "Quarterly"],
};
