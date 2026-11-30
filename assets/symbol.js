// Alphyx Insights — stock page. Renders symbol.html?s=TICKER from stockProfile() (stockdata.js).
// Loads after app.js, stocks.js and stockdata.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const sym = (new URLSearchParams(location.search).get("s") || "AVGO").toUpperCase().replace(/[^A-Z.]/g, "").slice(0, 6) || "AVGO";
  const P = stockProfile(sym);

  // ───────── Unknown ticker ─────────
  if (!P) {
    document.title = `${sym} | Alphyx Insights`;
    ["sym-head", "sym-tabs", "sym-grid"].forEach((id) => { $(id).hidden = true; });
    $("sym-crumbs").insertAdjacentHTML("beforeend", `<span>/</span><span>${sym}</span>`);
    const ETF_TICKERS = ["VOO", "SPY", "VTI", "QQQ", "IWM", "XLK", "SMH", "XLF", "XLE", "SCHD", "VIG", "VYM", "BND", "AGG", "TLT", "VXUS", "VEA", "EEM", "ARKK", "ICLN", "GLD", "XBI", "IBIT", "SGOV"];
    if (ETF_TICKERS.includes(sym)) {
      $("miss-title").textContent = `${sym} is an ETF`;
      $("sym-missing").querySelector("p").innerHTML = `Funds have their own page with fees, holdings and overlap. <a href="etfs.html" style="color:var(--teal);font-weight:600">Open ETFs ↗</a><br>Or pick a stock:`;
    } else $("miss-title").textContent = `We don't cover ${sym} yet`;
    $("miss-list").innerHTML = STOCKS.map((s) => `<a class="chip" href="symbol.html?s=${s.s}">${s.s}</a>`).join("");
    $("sym-missing").hidden = false;
    return;
  }

  // ───────── Helpers ─────────
  const usd = (v, d = 2) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
  const pct = (v, d = 1) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}%`;
  const ud = (v) => (v >= 0 ? "up" : "down");
  const rate = (score) => { const [l, c] = ratingLabel(score); return `<span class="rating ${c}">${l}</span>`; };
  const gb = (g) => `<b class="${gradeClass(g)}">${pretty(g)}</b>`;
  const link = (s) => `symbol.html?s=${encodeURIComponent(s)}`;
  const FACTOR_NOTES = ["Revenue, EPS, cash flow growth", "Margins, returns on capital", "Multiples vs. sector", "Price performance vs. sector", "Analyst estimate changes"];

  // ───────── Header ─────────
  document.title = `${P.s} ${P.n.replace(/ (Inc\.|Corporation|Corp\.)$/, "")} Stock | Alphyx Insights`;
  $("sym-crumbs").insertAdjacentHTML("beforeend", `<span>/</span><a href="screener.html">${P.ind}</a><span>/</span><span>${P.s}</span>`);
  $("sym-head").innerHTML = `
    <div class="sym-title">
      <span class="sym-logo">${P.s}</span>
      <div><h1><span class="mono">${P.s}</span>${P.n}</h1><div class="sym-sub">${P.exch} · ${P.sec} · ${P.ind} · USD</div></div>
    </div>
    <div class="sym-price">
      <span class="px">${usd(P.px)}</span>
      <span class="chg ${ud(P.chg)}">${P.chg >= 0 ? "+" : "−"}$${Math.abs(P.chgAbs).toFixed(2)} (${pct(P.chg, 2)})</span>
      <span class="when">${P.live ? `Updated ${new Date(P.live.priceAsOf).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · delayed` : "As of Nov 30, 2026, 11:42 AM ET"} · <span class="demo-tag" style="color:var(--text-3);border-color:var(--line-strong)">Demo data</span></span>
    </div>
    <div class="sym-actions">
      <a class="btn btn-outline" href="portfolio.html">+ Watchlist</a>
      <a class="btn btn-outline" href="#">Set alert</a>
      <a class="btn btn-primary" href="portfolio.html">Add to portfolio</a>
    </div>`;
  const chart = $("px-chart");
  chart.dataset.chart = P.s.toLowerCase();
  chart.dataset.last = String(P.px);
  chart.setAttribute("aria-label", `${P.s} price history`);
  chart.dispatchEvent(new Event("chart:redraw"));

  // ───────── Summary ─────────
  const R = P.ratings;
  const rs = (label, [score, note]) => `<div class="rs"><span class="lbl">${label}</span><span class="score">${score.toFixed(2)}</span><div class="meter"><i style="left:${((score - 1) / 4) * 100}%"></i></div>${rate(score)}<small>${note}</small></div>`;
  const feedItem = (a) => `<li class="feed-item" data-stance="${a.stance}"><div>
      <div class="chip-row"><span class="tag">${a.tag}</span>${rate(a.score)}${a.pro ? '<span class="premium-badge">Pro</span>' : ""}</div>
      <h3><a href="article.html">${a.title}</a></h3><p>${a.dek}</p>
      <div class="meta"><b>${a.author}</b><span class="sep"></span><span>${a.when}</span><span class="sep"></span><span>${a.comments} comments</span></div>
    </div><div class="thumb" data-thumb="${a.thumb}" data-dir="${a.dir}"></div></li>`;
  const newsList = (items) => `<ul class="news-list">${items.map(([t, title, cat, tag]) => `<li><time>${t}</time><div><a href="#">${title}</a><div class="meta">${tag ? `<span class="tag">${tag}</span>` : ""}<span>${cat}</span></div></div></li>`).join("")}</ul>`;
  const last4 = [...P.eps].slice(-4).reverse();
  const peerRow = (s, self) => `<tr><td>${self ? `<b class="mono">${s.s}</b>` : `<a class="mono" href="${link(s.s)}"><b>${s.s}</b></a>`}</td><td>${usd(s.px)}</td><td class="${ud(s.chg)}">${pct(s.chg, 2)}</td><td>${fmtCap(s.cap)}</td><td>${s.pe ? s.pe.toFixed(1) + "x" : "NM"}</td><td>${rate(s.score)}</td></tr>`;
  const self = STOCKS.find((x) => x.s === P.s);

  $("p-summary").innerHTML = `
    <section class="card"><dl class="stat-grid">${P.stats.map(([k, v]) => `<div class="stat"><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></section>
    <section class="card">
      <div class="card-head"><h3>Ratings summary</h3><a href="#ratings" data-goto="ratings">Rating details ↗</a></div>
      <div class="ratings-summary">${rs("Alphyx Rating", R.quant)}${rs("Alphyx Analysts", R.analysts)}${rs("Wall Street", R.street)}</div>
    </section>
    <section>
      <div class="section-head" style="margin-top:8px"><h2>Analysis on ${P.s}</h2><a href="#analysis" data-goto="analysis">All ${P.s} analysis ↗</a></div>
      <ul class="feed">${P.an.items.slice(0, 3).map(feedItem).join("")}</ul>
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><h3>Earnings history</h3><a href="#earnings" data-goto="earnings">Next: ${P.next.when.split(" · ")[0].replace(/^\w+, /, "")} ↗</a></div>
        <div class="card-body table-scroll"><table class="data-table compact">
          <thead><tr><th>Quarter</th><th>EPS est.</th><th>EPS actual</th><th>Surprise</th></tr></thead>
          <tbody>${last4.map((e) => { const s = (e[3] / e[2] - 1) * 100; return `<tr><td>${e[0]}</td><td>${usd(e[2])}</td><td>${usd(e[3])}</td><td><span class="beat ${ud(s)}">${pct(s)}</span></td></tr>`; }).join("")}</tbody>
        </table></div>
      </section>
      <section class="card">
        <div class="card-head"><h3>Dividends</h3>${P.div ? '<a href="#dividends" data-goto="dividends">Full history ↗</a>' : ""}</div>
        <div class="card-body">${P.div ? `<dl class="kv" style="margin-top:8px">
          <dt>Annual payout (FWD)</dt><dd>${usd(P.div.annual)}</dd><dt>Yield (FWD)</dt><dd>${P.div.yld.toFixed(2)}%</dd>
          <dt>Payout ratio</dt><dd>${P.div.payout}%</dd><dt>5Y growth (CAGR)</dt><dd class="${P.div.g5 > 0 ? "up" : ""}">${P.div.g5 > 0 ? "+" + P.div.g5.toFixed(1) + "%" : "—"}</dd>
          <dt>Years of growth</dt><dd>${P.div.years}</dd><dt>Next ex-date</dt><dd>${P.div.ex}</dd></dl>`
          : `<p class="no-div">${P.s} doesn't pay a dividend. Returns to shareholders come from share price and, where applicable, buybacks.</p>`}</div>
      </section>
    </div>
    <section class="card">
      <div class="card-head"><h3>Peer comparison</h3><a href="screener.html">Compare more ↗</a></div>
      <div class="card-body table-scroll"><table class="data-table compact">
        <thead><tr><th>Symbol</th><th>Price</th><th>1D</th><th>Mkt cap</th><th>${P.live ? "P/E (TTM)" : "P/E (FWD)"}</th><th>Rating</th></tr></thead>
        <tbody>${peerRow(self, true)}${P.peers.map((s) => peerRow(s)).join("")}</tbody>
      </table></div>
    </section>
    <section class="card">
      <div class="card-head"><h3>${P.s} news</h3><a href="#news" data-goto="news">All ${P.s} news ↗</a></div>
      <div class="card-body">${newsList(P.news.slice(0, 3))}</div>
    </section>`;

  // ───────── Ratings tab ─────────
  const G = P.grades, pt = P.pt;
  const ptPos = (v) => Math.max(0, Math.min(100, ((v - pt.low) / (pt.high - pt.low)) * 100));
  const distColors = ["var(--up)", "color-mix(in srgb, var(--up) 55%, transparent)", "var(--hold)", "color-mix(in srgb, var(--down) 55%, transparent)", "var(--down)"];
  const distMax = Math.max(...P.dist, 1);
  const rankLbl = (p) => (p >= 50 ? `Top ${100 - p}%` : `Bottom ${p}%`);
  $("p-ratings").innerHTML = `
    <section class="card">
      <div class="card-head"><h3>Alphyx Rating history</h3><a href="ratings.html">How ratings work ↗</a></div>
      <div class="card-body">
        <div class="rh-top"><div><span class="score-lg">${R.quant[0].toFixed(2)}</span>${rate(R.quant[0])}</div><small>${P.histNote}</small></div>
        <svg class="mini-chart" id="rating-hist" role="img" aria-label="Alphyx Rating over the last 12 months"></svg>
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h3>Factor grades over time</h3><span class="an-count">Graded against ${G.universe} ${P.ind.toLowerCase()} stocks</span></div>
      <div class="card-body table-scroll"><table class="data-table compact fg-table">
        <thead><tr><th>Factor</th><th>Now</th><th>3M ago</th><th>6M ago</th><th>Sector rank</th></tr></thead>
        <tbody>${FACTORS.map((f, i) => `<tr><td>${f}</td><td class="grade">${gb(G.now[i])}</td><td class="grade">${gb(G.m3[i])}</td><td class="grade">${gb(G.m6[i])}</td><td><span class="pctl"><i style="width:${G.pctl[i]}%"></i></span>${rankLbl(G.pctl[i])}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><h3>Wall Street ratings</h3><span class="an-count">${P.nStreet} analysts</span></div>
        <div class="card-body"><div class="dist">${["Strong Buy", "Buy", "Hold", "Sell", "Strong Sell"].map((l, i) => `<div><span>${l}</span><span class="dist-bar"><i style="width:${(P.dist[i] / distMax) * 61}%;background:${distColors[i]}"></i></span><b>${P.dist[i]}</b></div>`).join("")}</div></div>
      </section>
      <section class="card">
        <div class="card-head"><h3>Price targets</h3><span class="an-count">12-month</span></div>
        <div class="card-body"><div class="pt">
          <div class="pt-avg"><span>Average</span><b>${usd(pt.avg)}</b><small class="${ud(pt.avg - P.px)}">${pct((pt.avg / P.px - 1) * 100)} from ${usd(P.px)}</small></div>
          <div class="pt-range" aria-label="Low ${usd(pt.low)}, average ${usd(pt.avg)}, high ${usd(pt.high)}, current ${usd(P.px)}">
            <span class="pt-cur" style="left:${ptPos(P.px)}%"><em>Now</em></span><span class="pt-mean" style="left:${ptPos(pt.avg)}%"></span>
          </div>
          <div class="pt-lbl"><span>Low ${usd(pt.low, 0)}</span><span>High ${usd(pt.high, 0)}</span></div>
        </div></div>
      </section>
    </div>`;

  // ───────── Financials tab ─────────
  $("p-financials").innerHTML = `
    <section class="card">
      <div class="card-head"><h3>Revenue and net income</h3>
        ${P.qtr ? '<div class="range" id="fin-period" role="group" aria-label="Period"><button data-per="annual" aria-pressed="true">Annual</button><button data-per="quarterly" aria-pressed="false">Quarterly</button></div>' : '<span class="an-count">Annual</span>'}
      </div>
      <div class="card-body">
        <div class="legend"><span><i style="background:var(--teal)"></i>Revenue</span><span><i style="background:var(--up)"></i>Net income</span></div>
        <svg class="mini-chart tall" id="fin-chart" role="img" aria-label="Revenue and net income"></svg>
      </div>
    </section>
    <section class="card">
      <div class="tabs" id="fin-stmt" role="tablist" style="padding:0 12px;margin:0">
        <button role="tab" data-stmt="income" aria-selected="true">Income statement</button>
        <button role="tab" data-stmt="balance" aria-selected="false">Balance sheet</button>
        <button role="tab" data-stmt="cash" aria-selected="false">Cash flow</button>
      </div>
      <div class="table-scroll"><table class="data-table fin-table" id="fin-table"></table></div>
      <p class="rt-note" style="padding:0 18px 14px">${P.fin.unit} <span class="premium-badge">Pro</span> 10 years and CSV export.</p>
    </section>`;

  // ───────── Earnings tab ─────────
  const N = P.next;
  $("p-earnings").innerHTML = `
    <section class="card next-er">
      <div><p class="eyebrow">Next earnings · ${N.label}</p><h3>${N.when}</h3>
        <p class="muted">${N.call} <a href="earnings.html" style="color:var(--teal);font-weight:600">Earnings calendar ↗</a></p></div>
      <dl class="er-kpis">
        <div><dt>EPS estimate</dt><dd>${N.eps != null ? usd(N.eps) : "—"}</dd></div>
        <div><dt>Revenue estimate</dt><dd>${N.rev != null ? fmtBig(N.rev) : "—"}</dd></div>
        <div><dt>Implied move</dt><dd>${N.move != null ? `±${N.move.toFixed(1)}%` : "—"}</dd></div>
        <div><dt>Revisions, 90 days</dt><dd>${N.up != null ? `<span class="up">${N.up} up</span> · <span class="down">${N.down} down</span>` : "—"}</dd></div>
      </dl>
    </section>
    <section class="card">
      <div class="card-head"><h3>EPS: estimate vs. actual</h3><div class="legend" style="margin:0"><span><i class="ring"></i>Estimate</span><span><i style="background:var(--up)"></i>Beat</span><span><i style="background:var(--down)"></i>Miss</span></div></div>
      <div class="card-body"><svg class="mini-chart" id="eps-chart" role="img" aria-label="EPS estimate versus actual, last 8 quarters"></svg></div>
    </section>
    <section class="card">
      <div class="card-head"><h3>Earnings history</h3><span class="an-count">${P.epsNote || `Beat EPS ${P.beats} of last 8 quarters`}</span></div>
      <div class="table-scroll"><table class="data-table">
        <thead><tr><th>Quarter</th><th>Reported</th><th>EPS est.</th><th>EPS actual</th><th>Surprise</th><th>Revenue</th><th>Rev. surprise</th><th>Next-day move</th></tr></thead>
        <tbody>${[...P.eps].reverse().map((e) => { const s = (e[3] / e[2] - 1) * 100 * Math.sign(e[2] || 1); const c = (v) => (v == null ? "—" : `<span class="${ud(v)}">${pct(v)}</span>`); return `<tr><td><b>${e[0]}</b></td><td class="muted">${e[1]}</td><td>${usd(e[2])}</td><td><b>${usd(e[3])}</b></td><td>${c(s)}</td><td>${e[4] != null ? fmtBig(e[4]) : "—"}</td><td>${c(e[5])}</td><td>${c(e[6])}</td></tr>`; }).join("")}</tbody>
      </table></div>
    </section>`;

  // ───────── Dividends tab ─────────
  const D = P.div;
  $("p-dividends").innerHTML = D ? `
    <section class="card"><dl class="stat-grid">
      <div class="stat"><dt>Annual payout (FWD)</dt><dd>${usd(D.annual)}</dd></div><div class="stat"><dt>Yield (FWD)</dt><dd>${D.yld.toFixed(2)}%</dd></div>
      <div class="stat"><dt>Payout ratio</dt><dd>${D.payout === "—" ? "—" : D.payout + "%"}</dd></div><div class="stat"><dt>Safety grade${P.live ? " (demo)" : ""}</dt><dd><b class="sg ${gradeClass(D.safety)}">${pretty(D.safety)}</b></dd></div>
      <div class="stat"><dt>5Y growth (CAGR)</dt><dd class="${D.g5 > 0 ? "up" : ""}">${D.g5 > 0 ? "+" + D.g5.toFixed(1) + "%" : "—"}</dd></div><div class="stat"><dt>Years of raises</dt><dd>${D.years}</dd></div>
      <div class="stat"><dt>Frequency</dt><dd>${D.freq}</dd></div><div class="stat"><dt>Next ex-date</dt><dd>${D.ex}</dd></div>
    </dl></section>
    <section class="card">
      <div class="card-head"><h3>Dividends per share by year</h3><span class="an-count">${D.note}</span></div>
      <div class="card-body"><svg class="mini-chart" id="div-chart" role="img" aria-label="Annual dividends per share"></svg></div>
    </section>
    <section class="card">
      <div class="card-head"><h3>Payment history</h3><a href="dividends.html">Dividend stocks ↗</a></div>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Ex-date</th><th>Pay date</th><th>Amount</th><th>Change</th></tr></thead>
        <tbody>${D.pays.map(([ex, pay, amt, c]) => `<tr><td>${ex}</td><td>${pay}</td><td>$${amt.toFixed(4)}</td><td class="${c.startsWith("+") ? "up" : c === "Declared" ? "muted" : ""}">${c}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>` : `
    <section class="card empty-tab"><h3>${P.s} doesn't pay a dividend</h3>
      <p>The company returns cash, if at all, through share buybacks. Looking for income? <a href="dividends.html">Browse dividend stocks ↗</a></p></section>`;

  // ───────── Valuation tab ─────────
  const V = P.val;
  $("p-valuation").innerHTML = `
    <section class="card val-call"><span class="rating ${gradeClass(V.grade) === "g-a" ? "r-buy" : gradeClass(V.grade) === "g-d" ? "r-sell" : "r-hold"}">Valuation ${pretty(V.grade)}</span><p>${V.text}</p></section>
    ${V.pe && !V.noChart ? `<section class="card">
      <div class="card-head"><h3>Forward P/E, 5 years</h3><div class="legend" style="margin:0"><span><i style="background:var(--teal)"></i>${P.s}</span><span><i class="dash"></i>5Y average</span></div></div>
      <div class="card-body"><svg class="mini-chart tall" id="pe-chart" role="img" aria-label="Forward P/E over five years with five-year average"></svg></div>
    </section>` : ""}
    <section class="card">
      <div class="card-head"><h3>Multiples</h3><span class="an-count">vs. ${V.sector} sector</span></div>
      <div class="table-scroll"><table class="data-table val-table">
        <thead><tr><th>Metric</th><th>${P.s}</th><th>Sector median</th><th>vs. sector</th><th>${P.s} 5Y avg.</th><th>Grade</th></tr></thead>
        <tbody>${V.rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="${r[3] === "—" ? "" : r[6] ? "up" : "down"}">${r[3]}</td><td>${r[4]}</td><td class="grade">${r[5] === "—" ? "—" : gb(r[5])}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>`;

  // ───────── Analysis + News tabs ─────────
  const A = P.an;
  $("p-analysis").innerHTML = `
    <section class="card an-sum">
      <div><b>${A.bull}</b><span>Bullish</span></div><div><b>${A.neutral}</b><span>Neutral</span></div><div><b>${A.bear}</b><span>Bearish</span></div>
      <p>${A.bull + A.neutral + A.bear} articles on ${P.s} in the last 90 days. Contributors average ${A.avg.toFixed(2)}, ${rate(A.avg)}.</p>
    </section>
    <div class="filter-chips" role="group" aria-label="Filter analysis" id="an-chips">
      <button type="button" data-stance="all" aria-pressed="true">All</button><button type="button" data-stance="bull" aria-pressed="false">Bullish</button>
      <button type="button" data-stance="neutral" aria-pressed="false">Neutral</button><button type="button" data-stance="bear" aria-pressed="false">Bearish</button>
    </div>
    <ul class="feed" id="sym-an">${A.items.map(feedItem).join("")}</ul>`;
  $("p-news").innerHTML = `<section class="card"><div class="card-head"><h3>${P.s} news</h3><a href="news.html">All market news ↗</a></div><div class="card-body">${newsList(P.news)}</div></section>`;

  // ───────── Sidebar ─────────
  $("sym-side").innerHTML = `
    <section class="card">
      <div class="card-head"><h3>Factor grades</h3><a href="#ratings" data-goto="ratings">Details ↗</a></div>
      <div class="card-body"><table class="factor-table">${FACTORS.map((f, i) => `<tr><td>${f}<small>${FACTOR_NOTES[i]}</small></td><td class="grade">${gb(G.now[i])}</td></tr>`).join("")}</table></div>
    </section>
    <div class="promo">
      <p class="eyebrow" style="color:var(--teal-bright)">Alphyx Pro</p>
      <h3>Get the full ${P.s} picture.</h3>
      <ul><li>Quant rating history and drivers</li><li>10 years of financials, exportable</li><li>Alerts on rating changes</li></ul>
      <a class="btn btn-primary" href="pricing.html">Try 14 days free</a>
    </div>
    <section class="card about">
      <div class="card-head"><h3>About ${P.n.replace(/ (Inc\.|Corporation|Corp\.|Co\.)$/, "")}</h3></div>
      <div class="card-body"><p>${P.about.desc}</p>
        <dl class="kv"><dt>Sector</dt><dd>${P.sec}</dd><dt>Industry</dt><dd>${P.ind}</dd><dt>Headquarters</dt><dd>${P.about.hq}</dd><dt>Employees</dt><dd>${P.about.emp}</dd></dl>
      </div>
    </section>`;

  drawThumbs(document.getElementById("sym-grid"));

  // ───────── Charts ─────────
  const size = (svg) => [svg.clientWidth || 640, svg.clientHeight || 200];
  const el = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
  const bfmt = (v) => `${v < 0 ? "−" : ""}$${Math.abs(v) >= 100 ? Math.abs(v).toFixed(0) : Math.abs(v).toFixed(1)}B`;

  function bars(svg, labels, series, fmt) {
    const [W, H] = size(svg), padB = 22, padT = 18, padL = 4;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = "";
    const all = series.flatMap((s) => s.v), max = Math.max(0, ...all) * 1.12 || 1, min = Math.min(0, ...all) * 1.12;
    const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
    const gw = (W - padL * 2) / labels.length, bw = Math.min(34, (gw * 0.7) / series.length);
    svg.appendChild(el("line", { x1: 0, x2: W, y1: y(0), y2: y(0), stroke: "var(--line-strong)" }));
    labels.forEach((l, i) => {
      const cx = padL + gw * i + gw / 2;
      series.forEach((s, j) => {
        const v = s.v[i], x = cx - (bw * series.length) / 2 + j * bw + 1;
        const r = el("rect", { x, y: Math.min(y(v), y(0)), width: bw - 2, height: Math.max(Math.abs(y(v) - y(0)), v ? 1 : 0), rx: 2, fill: v < 0 ? "var(--down)" : s.color });
        r.appendChild(el("title", {}, `${l} ${s.name}: ${fmt(v)}`));
        svg.appendChild(r);
        if (j === 0 && v) svg.appendChild(el("text", { x: x + (bw - 2) / 2, y: y(v) - 5, "text-anchor": "middle", class: "val" }, fmt(v)));
      });
      svg.appendChild(el("text", { x: cx, y: H - 6, "text-anchor": "middle" }, l));
    });
  }

  function line(svg, labels, vals, o) {
    const [W, H] = size(svg), padB = 22, padT = 12, padL = 18, padR = 44;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = "";
    const x = (i) => padL + (i / (vals.length - 1)) * (W - padL - padR);
    const y = (v) => padT + (1 - (v - o.min) / (o.max - o.min)) * (H - padT - padB);
    (o.bands || []).forEach((b) => svg.appendChild(el("rect", { x: padL, width: W - padL - padR, y: y(b[1]), height: y(b[0]) - y(b[1]), fill: b[2] })));
    o.ticks.forEach((t) => { svg.appendChild(el("line", { x1: padL, x2: W - padR, y1: y(t), y2: y(t), stroke: "var(--line)" })); svg.appendChild(el("text", { x: W - padR + 6, y: y(t) + 4 }, o.tick(t))); });
    if (o.ref != null) svg.appendChild(el("line", { x1: padL, x2: W - padR, y1: y(o.ref), y2: y(o.ref), stroke: "var(--text-3)", "stroke-dasharray": "4 4" }));
    svg.appendChild(el("path", { d: vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2, "stroke-linejoin": "round" }));
    if (o.dots) vals.forEach((v, i) => { const c = el("circle", { cx: x(i), cy: y(v), r: 3, fill: "var(--teal)" }); c.appendChild(el("title", {}, `${labels[i]}: ${o.tick(v)}`)); svg.appendChild(c); });
    svg.appendChild(el("circle", { cx: x(vals.length - 1), cy: y(vals[vals.length - 1]), r: 4.5, fill: "var(--teal)", stroke: "var(--surface)", "stroke-width": 2 }));
    const step = Math.ceil(labels.length / (o.maxLabels || 12));
    labels.forEach((l, i) => { if (l && i % step === 0) svg.appendChild(el("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, l)); });
  }

  function epsChart(svg) {
    const [W, H] = size(svg), padB = 22, padT = 16;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = "";
    const all = P.eps.flatMap((e) => [e[2], e[3]]), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo || 1) * 0.12;
    const gw = W / P.eps.length, y = (v) => padT + (1 - (v - lo + pad) / (hi - lo + pad * 2)) * (H - padT - padB);
    P.eps.forEach((e, i) => {
      const cx = gw * i + gw / 2, beat = e[3] >= e[2];
      svg.appendChild(el("line", { x1: cx, x2: cx, y1: y(e[2]), y2: y(e[3]), stroke: beat ? "var(--up)" : "var(--down)", "stroke-width": 2 }));
      svg.appendChild(el("circle", { cx, cy: y(e[2]), r: 6, fill: "var(--surface)", stroke: "var(--text-3)", "stroke-width": 2 }));
      const a = el("circle", { cx, cy: y(e[3]), r: 6, fill: beat ? "var(--up)" : "var(--down)" });
      a.appendChild(el("title", {}, `${e[0]}: est ${usd(e[2])}, actual ${usd(e[3])}`));
      svg.appendChild(a);
      svg.appendChild(el("text", { x: cx, y: Math.min(y(e[2]), y(e[3])) - 10, "text-anchor": "middle", class: "val" }, usd(e[3])));
      svg.appendChild(el("text", { x: cx, y: H - 6, "text-anchor": "middle" }, e[0].replace(" FY", " '").replace(/ 20(\d\d)$/, " '$1")));
    });
  }

  // ───────── Financial tables ─────────
  const fmtFin = (v, t) => (v == null || !isFinite(v) ? "—" : t === "eps" ? usd(v) : t === "pct" ? `${v.toFixed(1)}%` : t === "x" ? `${v.toFixed(2)}x` : `${v < 0 ? "−" : ""}$${Math.abs(v).toFixed(Math.abs(v) < 1 ? 2 : 1)}`);
  let stmt = "income", per = "annual";
  function finTable() {
    $("fin-table").innerHTML = `<thead><tr><th>USD billions</th>${P.fin.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>` +
      P.fin.rows[stmt].map(([name, vals, t]) => `<tr class="${t === "b" ? "strong" : ""}"><td>${name}</td>${vals.map((v, c) => {
        const prev = c > 0 && P.fin.cols[c] !== "TTM" ? vals[c - 1] : null; // TTM overlaps the last fiscal year
        const g = t === "b" && prev > 0 && v > 0 ? `<small class="${ud(v - prev)}">${pct((v / prev - 1) * 100, 0)}</small>` : "";
        return `<td>${fmtFin(v, t)}${g}</td>`;
      }).join("")}</tr>`).join("") + "</tbody>";
    document.querySelectorAll("#fin-stmt [data-stmt]").forEach((b) => b.setAttribute("aria-selected", b.dataset.stmt === stmt));
  }
  function finChart() {
    const a = per === "annual", rows = P.fin.rows.income;
    bars($("fin-chart"), a ? P.fin.cols : P.qtr.cols, [
      { name: "Revenue", v: (a ? rows[0][1] : P.qtr.rev).map((v) => v ?? 0), color: "var(--teal)" },
      { name: "Net income", v: (a ? rows[4][1] : P.qtr.ni).map((v) => v ?? 0), color: "var(--up)" },
    ], bfmt);
    document.querySelectorAll("#fin-period [data-per]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.per === per));
  }

  // P/E history: a seeded walk rescaled to the stated 5-year average and today's multiple
  function peSeries() {
    const raw = walk(`${P.s}-pe-5y`, 60, V.pe > V.pe5 ? 0.25 : -0.25), mean = raw.reduce((a, b) => a + b, 0) / raw.length, last = raw[raw.length - 1];
    const k = (V.pe - V.pe5) / (last - mean || 1);
    return raw.map((v) => Math.max(1, V.pe5 + (v - mean) * k));
  }

  const DRAW = {
    summary: () => chart.dispatchEvent(new Event("chart:redraw")),
    ratings: () => line($("rating-hist"), ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], P.hist, {
      min: Math.max(1, Math.floor(Math.min(...P.hist) * 2) / 2 - 0.5), max: 5, dots: true, tick: (v) => v.toFixed(2),
      ticks: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].filter((t) => t >= Math.max(1, Math.floor(Math.min(...P.hist) * 2) / 2 - 0.5)),
      bands: [[4.5, 5, "var(--up-bg)"]],
    }),
    financials: () => { finChart(); finTable(); },
    earnings: () => epsChart($("eps-chart")),
    dividends: () => D && bars($("div-chart"), D.hist.lbl, [{ name: "Dividends per share", v: D.hist.v, color: "var(--teal)" }], (v) => `$${v.toFixed(2)}`),
    valuation: () => {
      if (!V.pe || V.noChart) return;
      const s = peSeries(), lo = Math.floor(Math.min(...s) / 5) * 5, hi = Math.ceil(Math.max(...s) / 5) * 5;
      const ticks = []; for (let t = lo; t <= hi; t += hi - lo > 40 ? 10 : 5) ticks.push(t);
      line($("pe-chart"), s.map((_, i) => (i % 12 === 11 ? String(2022 + Math.floor(i / 12)) : "")), s, { min: lo, max: hi, ticks, tick: (v) => `${v.toFixed(0)}x`, ref: V.pe5, maxLabels: 60 });
    },
  };

  // ───────── Tabs: draw on show, keep in URL ─────────
  const bar = document.querySelector('[data-tabs="sym"]');
  let current = "summary";
  function show(name, push) {
    const btn = bar.querySelector(`[data-tab="${name}"]`);
    if (!btn) return;
    if (btn.getAttribute("aria-selected") !== "true") btn.click(); // app.js toggles the panels
    current = name;
    if (DRAW[name]) DRAW[name](); // the panel is visible by now, so sizes are real
    if (push) {
      history.replaceState(null, "", location.pathname + location.search + (name === "summary" ? "" : "#" + name));
      const top = $("sym-tabs").getBoundingClientRect().top + scrollY - 104;
      if (scrollY > top) scrollTo({ top, behavior: "smooth" });
    }
  }
  bar.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab, true); });
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-goto]"); if (a) { e.preventDefault(); show(a.dataset.goto, true); } });
  addEventListener("resize", () => current !== "summary" && DRAW[current] && DRAW[current]());

  document.querySelectorAll("#fin-stmt [data-stmt]").forEach((b) => b.addEventListener("click", () => { stmt = b.dataset.stmt; finTable(); }));
  document.querySelectorAll("#fin-period [data-per]").forEach((b) => b.addEventListener("click", () => { per = b.dataset.per; finChart(); }));
  document.querySelectorAll("#an-chips [data-stance]").forEach((b) => b.addEventListener("click", () => {
    const s = b.dataset.stance;
    document.querySelectorAll("#an-chips [data-stance]").forEach((o) => o.setAttribute("aria-pressed", o === b));
    document.querySelectorAll("#sym-an [data-stance]").forEach((li) => { li.hidden = s !== "all" && li.dataset.stance !== s; });
  }));

  const h = location.hash.slice(1);
  if (bar.querySelector(`[data-tab="${h}"]`)) show(h, false);
})();
