// Alphyx Insights — live market data layer.
// Reads data/live/*.json written by scripts/fetch_fmp.py and swaps real figures in for the demo ones.
// Load it right after stocks.js (or after app.js on pages without stocks.js), before any page script.
//
// When it runs:
//   • Locally (python3 -m http.server): automatically, if data/live/quotes.json exists.
//   • On alphyx.io: only when LIVE_ON_PUBLIC_SITE is true. Keep it false while on FMP's free plan,
//     whose terms don't allow showing its data on a public website.
//   • Add ?data=demo or ?data=live to any URL to switch (remembered in this browser).
const LIVE_ON_PUBLIC_SITE = false;

const LIVE = (() => {
  let mode = "auto";
  try {
    const q = new URLSearchParams(location.search).get("data");
    if (q === "demo" || q === "live" || q === "auto") localStorage.setItem("alphyx-data", q);
    mode = localStorage.getItem("alphyx-data") || "auto";
  } catch (_) {}
  if (mode === "demo") return null;
  const publicHost = /(^|\.)alphyx\.io$/.test(location.hostname) || location.hostname.endsWith("github.io");
  if (publicHost && !LIVE_ON_PUBLIC_SITE) return null;

  // Synchronous on purpose: every page script below expects STOCKS to be final when it runs.
  const getJSON = (url) => {
    try {
      const x = new XMLHttpRequest();
      x.open("GET", url, false);
      x.send();
      return x.status === 200 ? JSON.parse(x.responseText) : null;
    } catch (_) { return null; }
  };
  const quotes = getJSON("data/live/quotes.json");
  if (!quotes || !quotes.stocks) return null;

  if (typeof STOCKS !== "undefined") {
    for (const st of STOCKS) {
      const q = quotes.stocks[st.s];
      if (!q) continue;
      if (q.px != null) st.px = q.px;
      if (q.chg != null) st.chg = q.chg;
      if (q.cap) st.cap = q.cap;
      if ("pe" in q) st.pe = q.pe && q.pe > 0 ? q.pe : null; // trailing P/E in live mode
      if (q.yld != null) st.yld = q.yld;
      st.live = true;
    }
  }

  const cache = {};
  const stock = (s) => (s in cache ? cache[s] : (cache[s] = getJSON(`data/live/stocks/${encodeURIComponent(s)}.json`)));
  const when = (iso) => { try { return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (_) { return iso; } };

  // ── Labels: say plainly what is live and what is still demo ──
  function label() {
    const mock = /MOCK/.test(quotes.meta?.source || "");
    const tagText = mock ? "Mock data" : "Live · FMP";
    const tip = `${quotes.meta?.source || "FMP"} · prices updated ${when(quotes.meta?.updated)}. Alphyx Ratings, factor grades, analysis and news are still demo content.`;
    // Only pages whose main figures come from the live feed get relabelled; editorial pages stay "Demo data"
    const livePage = /(symbol|screener|ratings|dividends|portfolio)\.html$/.test(location.pathname);
    document.querySelectorAll(".demo-tag").forEach((t) => {
      const inStrip = !!t.closest(".market-strip");
      if (inStrip && !Object.keys(quotes.indices || {}).length) return; // strip stays demo without index data
      if (!inStrip && !livePage) return;
      t.textContent = tagText;
      t.title = tip;
      t.classList.add("live-tag");
    });
    // Market strip index levels
    const fmt = (v, d = 2) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    document.querySelectorAll(".market-strip .tick").forEach((tick) => {
      const name = tick.querySelector("b")?.textContent.trim();
      const ix = quotes.indices?.[name];
      if (!ix || ix.px == null) return;
      const chg = ix.chg ?? 0;
      tick.innerHTML = `<b>${name}</b> ${fmt(ix.px)} <span class="${chg >= 0 ? "up" : "down"}">${chg >= 0 ? "+" : "−"}${Math.abs(chg).toFixed(2)}%</span>`;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", label);
  else label();

  // ── Stock page: overlay real figures on the generated profile ──
  function applyProfile(p) {
    const q = quotes.stocks[p.s];
    if (!q) return p;
    const f = stock(p.s) || {};
    const B = (v) => (v == null ? null : v / 1e9);
    const money = (v) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const r = f.ratios || {};
    p.live = { priceAsOf: q.priceAsOf, fundAsOf: f.asOf || null };

    if (q.px != null) { p.px = q.px; p.chg = q.chg ?? p.chg; p.chgAbs = q.chgAbs ?? p.chgAbs; }
    if (q.cap) p.cap = q.cap;
    p.exch = q.exchange || p.exch;
    p.ind = q.industry || p.ind;
    const vol = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : String(v));
    p.stats = [
      ["Market cap", fmtBig(p.cap)],
      ["P/E (TTM)", r.pe > 0 ? `${r.pe.toFixed(1)}x` : r.pe != null ? "NM" : "—"],
      ["EPS (TTM)", r.eps != null ? money(r.eps) : "—"],
      ["Div. yield (TTM)", q.yld ? `${q.yld.toFixed(2)}%` : r.yield === 0 ? "—" : q.yld != null ? `${q.yld.toFixed(2)}%` : "—"],
      ["Sector", q.sector || p.sec],
      ["52W range", q.yearLow != null ? `${money(q.yearLow)} – ${money(q.yearHigh)}` : "—"],
      ["Volume / Avg.", q.vol != null ? `${vol(q.vol)} / ${q.avgVol ? vol(q.avgVol) : "—"}` : "—"],
      ["Beta (5Y)", q.beta != null ? q.beta.toFixed(2) : "—"],
    ];
    if (q.desc) p.about = { desc: q.desc, hq: q.hq || p.about.hq, emp: q.employees ? Number(q.employees).toLocaleString("en-US") : p.about.emp };

    // Financial statements (annual, oldest first)
    const inc = [...(f.income || [])].reverse();
    if (inc.length) {
      const byFy = (rows) => Object.fromEntries((rows || []).map((x) => [x.fy || x.date, x]));
      const bal = byFy(f.balance), cf = byFy(f.cash);
      const key = (x) => x.fy || x.date;
      const col = (src, field) => inc.map((x) => { const row = src ? src[key(x)] : x; const v = row ? row[field] : null; return v == null ? null : field === "eps" ? v : B(v); });
      const rev = col(null, "revenue"), gp = col(null, "grossProfit");
      const de = inc.map((x) => { const b = bal[key(x)]; return b && b.debt != null && b.equity ? b.debt / b.equity : null; });
      p.fin = {
        cols: inc.map((x) => `FY${String(x.fy || x.date || "").slice(-2)}`),
        unit: "USD billions except per-share. Annual filings via Financial Modeling Prep.",
        rows: {
          income: [["Revenue", rev, "b"], ["Gross profit", gp], ["Gross margin", rev.map((v, i) => (v && gp[i] != null ? (gp[i] / v) * 100 : null)), "pct"], ["Operating income", col(null, "operatingIncome")], ["Net income", col(null, "netIncome"), "b"], ["EPS (diluted)", col(null, "eps"), "eps"]],
          balance: [["Cash and equivalents", col(bal, "cash")], ["Total assets", col(bal, "assets"), "b"], ["Total debt", col(bal, "debt")], ["Shareholders' equity", col(bal, "equity"), "b"], ["Debt / equity", de, "x"]],
          cash: [["Operating cash flow", col(cf, "ocf"), "b"], ["Capital spending", col(cf, "capex")], ["Free cash flow", col(cf, "fcf"), "b"], ["Dividends paid", col(cf, "dividends")], ["Share buybacks", col(cf, "buybacks")]],
        },
      };
      p.qtr = null; // quarterly statements aren't fetched on the free plan budget
    }

    // Earnings: reported quarters and the next report
    const today = new Date().toISOString().slice(0, 10);
    const fmtD = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const past = (f.earnings || []).filter((e) => e.epsActual != null && e.epsEst != null).sort((a, b) => a.date.localeCompare(b.date)).slice(-8);
    if (past.length) {
      p.eps = past.map((e) => {
        const d = new Date(e.date + "T12:00:00");
        const lbl = `${d.toLocaleDateString("en-US", { month: "short" })} '${String(d.getFullYear()).slice(-2)}`;
        const revS = e.revActual && e.revEst ? (e.revActual / e.revEst - 1) * 100 : null;
        return [lbl, fmtD(e.date), e.epsEst, e.epsActual, B(e.revActual), revS, null];
      });
      p.beats = p.eps.filter((e) => e[3] >= e[2]).length;
      p.epsNote = `Beat EPS ${p.beats} of last ${p.eps.length} reports`;
    }
    const next = (f.earnings || []).filter((e) => e.epsActual == null && e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (next) {
      const d = new Date(next.date + "T12:00:00");
      p.next = { label: "Next report", when: `${d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" })}`, call: "Time of day not confirmed.", eps: next.epsEst, rev: B(next.revEst), move: null, up: null, down: null };
    }

    // Dividends
    const divs = [...(f.dividends || [])].filter((d) => d.amount != null).sort((a, b) => b.ex.localeCompare(a.ex));
    if (divs.length) {
      const freq = divs[0].freq || "Quarterly";
      const perYear = /month/i.test(freq) ? 12 : /semi/i.test(freq) ? 2 : /annual/i.test(freq) ? 1 : 4;
      const annual = divs[0].amount * perYear;
      const years = {};
      divs.forEach((d) => { const y = d.ex.slice(0, 4); years[y] = (years[y] || 0) + d.amount; });
      const ys = Object.keys(years).sort();
      const thisYear = today.slice(0, 4);
      const full = ys.filter((y) => y < thisYear);
      let streak = 0;
      for (let i = full.length - 1; i > 0 && years[full[i]] > years[full[i - 1]] * 1.0001; i--) streak++;
      const g5 = full.length >= 6 ? (Math.pow(years[full[full.length - 1]] / years[full[full.length - 6]], 1 / 5) - 1) * 100 : null;
      p.div = {
        annual, yld: q.yld || (annual / p.px) * 100, payout: r.payout != null ? Math.round(r.payout * 100) : "—",
        safety: p.div?.safety || "B", g5: g5 ?? 0, years: full.length > 1 ? `${streak}${streak === full.length - 1 ? "+" : ""}` : "—",
        freq, ex: fmtD(divs[0].ex),
        hist: { lbl: ys, v: ys.map((y) => years[y]) },
        pays: divs.slice(0, 6).map((d, i) => {
          const prev = divs[i + 1];
          const c = d.ex > today ? "Declared" : prev && d.amount > prev.amount * 1.0001 ? `+${((d.amount / prev.amount - 1) * 100).toFixed(1)}%` : prev && d.amount < prev.amount * 0.9999 ? `−${((1 - d.amount / prev.amount) * 100).toFixed(1)}%` : "—";
          return [fmtD(d.ex), d.pay ? fmtD(d.pay) : "—", d.amount, c];
        }),
        note: `Per-share amounts as paid · ${ys[0]}–${ys[ys.length - 1]} from FMP`,
        liveSafety: false,
      };
    } else if (!q.yld) p.div = null;

    // Wall Street: price targets and rating counts
    if (f.pt && f.pt.avg) p.pt = { low: f.pt.low ?? f.pt.avg * 0.8, avg: f.pt.avg, high: f.pt.high ?? f.pt.avg * 1.2 };
    const g = f.grades || {};
    const counts = [g.strongBuy, g.buy, g.hold, g.sell, g.strongSell].map((v) => v || 0);
    const n = counts.reduce((a, b) => a + b, 0);
    if (n) {
      p.dist = counts;
      p.nStreet = n;
      p.ratings.street = [(5 * counts[0] + 4 * counts[1] + 3 * counts[2] + 2 * counts[3] + counts[4]) / n, `Consensus of ${n} analyst ratings (FMP)`];
    }

    // Valuation: real trailing multiples; sector median of P/E from the stocks we track
    if (Object.keys(r).length) {
      const peers = (typeof STOCKS !== "undefined" ? STOCKS : []).filter((s) => s.sec === p.sec && s.pe > 0).map((s) => s.pe).sort((a, b) => a - b);
      const med = peers.length ? peers[Math.floor(peers.length / 2)] : null;
      const xf = (v) => (v == null ? "—" : `${v.toFixed(1)}x`);
      const vs = med && r.pe > 0 ? (r.pe / med - 1) * 100 : null;
      const grade = (x) => (x == null ? "—" : x < 0.7 ? "A" : x < 0.85 ? "B+" : x < 1 ? "B" : x < 1.15 ? "C+" : x < 1.35 ? "C-" : x < 1.6 ? "D" : x < 2 ? "D-" : "F");
      p.val = {
        ...p.val,
        noChart: true,
        sector: `${p.sec} (${peers.length} tracked stocks)`,
        pe: r.pe > 0 ? r.pe : null,
        text: r.pe > 0
          ? `${p.s} trades at <b>${r.pe.toFixed(1)}x</b> trailing earnings${vs != null ? `, ${Math.abs(vs).toFixed(0)}% ${vs >= 0 ? "above" : "below"} the median of the ${p.sec.toLowerCase()} stocks we track` : ""}. The valuation grade below is still from the demo model.`
          : `${p.s} has no positive trailing earnings, so P/E doesn't apply. The valuation grade below is still from the demo model.`,
        rows: [
          ["P/E (TTM)", r.pe > 0 ? xf(r.pe) : "NM", med ? xf(med) : "—", vs != null ? `${vs >= 0 ? "+" : "−"}${Math.abs(vs).toFixed(0)}%` : "—", "—", vs != null ? grade(r.pe / med) : "—", vs != null && vs <= 0],
          ["PEG (TTM)", r.peg > 0 ? r.peg.toFixed(2) : "—", "—", "—", "—", "—"],
          ["Price / Sales (TTM)", r.ps > 0 ? xf(r.ps) : "—", "—", "—", "—", "—"],
          ["EV / EBITDA (TTM)", r.evEbitda > 0 ? xf(r.evEbitda) : "—", "—", "—", "—", "—"],
          ["Price / Free cash flow", r.pfcf > 0 ? xf(r.pfcf) : "—", "—", "—", "—", "—"],
          ["Dividend yield", q.yld ? `${q.yld.toFixed(2)}%` : "—", "—", "—", "—", "—"],
        ],
      };
    }
    return p;
  }

  return { meta: quotes.meta, quotes, indices: quotes.indices || {}, stock, applyProfile };
})();
