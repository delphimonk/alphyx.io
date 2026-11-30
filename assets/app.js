// Alphyx Insights — small UI helpers (no dependencies)

// Seeded pseudo-random walk so every thumbnail/sparkline is stable between loads
function walk(seed, n, drift) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pts = [];
  let v = 50;
  for (let i = 0; i < n; i++) {
    v += (rand() - 0.5) * 9 + drift;
    pts.push(v);
  }
  return pts;
}

function pathFrom(pts, w, h, pad) {
  const min = Math.min(...pts), max = Math.max(...pts);
  const span = max - min || 1;
  return pts.map((p, i) => {
    const x = pad + (i / (pts.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (p - min) / span) * (h - pad * 2);
    return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

// Sparklines: <svg class="spark" data-spark="SEED" data-dir="up|down">
document.querySelectorAll("[data-spark]").forEach((el) => {
  const up = el.dataset.dir !== "down";
  const pts = walk(el.dataset.spark, 28, up ? 0.9 : -0.9);
  el.setAttribute("viewBox", "0 0 64 22");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<path d="${pathFrom(pts, 64, 22, 2)}" fill="none" stroke="var(--${up ? "up" : "down"})" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
});

// Article thumbnails: <div class="thumb" data-thumb="SEED" data-dir="up|down">
// drawThumbs(root) is also called by pages that render articles after load
function drawThumbs(root = document) { root.querySelectorAll("[data-thumb]").forEach((el) => {
  const up = el.dataset.dir !== "down";
  const pts = walk(el.dataset.thumb, 40, up ? 0.7 : -0.7);
  const line = pathFrom(pts, 132, 88, 10);
  const grid = Array.from({ length: 5 }, (_, i) => `<line x1="${i * 33}" y1="0" x2="${i * 33}" y2="88" stroke="rgba(255,255,255,0.05)"/>`).join("");
  el.innerHTML = `<svg viewBox="0 0 132 88" preserveAspectRatio="none" aria-hidden="true">
    ${grid}
    <path d="${line} L122,88 L10,88 Z" fill="rgba(58,154,163,0.16)"/>
    <path d="${line}" fill="none" stroke="#5cc1c9" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M104 24 L118 10 M108 10 H118 V20" stroke="#3a9aa3" stroke-width="3" fill="none"/>
  </svg>`;
}); }
drawThumbs();

// Search: Enter on a ticker opens its stock page
document.querySelectorAll(".search input").forEach((input) => {
  input.addEventListener("keydown", (e) => {
    const q = input.value.trim().toUpperCase();
    if (e.key === "Enter" && /^[A-Z][A-Z.]{0,5}$/.test(q)) location.href = `symbol.html?s=${encodeURIComponent(q)}`;
  });
});

// Tabs: <div class="tabs" data-tabs="group"> buttons with data-tab="id"; panels with data-panel="group:id"
document.querySelectorAll("[data-tabs]").forEach((bar) => {
  const group = bar.dataset.tabs;
  bar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    bar.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b === btn));
    document.querySelectorAll(`[data-panel^="${group}:"]`).forEach((p) => {
      p.hidden = p.dataset.panel !== `${group}:${btn.dataset.tab}`;
    });
  });
});

// "/" focuses search
document.addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.target.closest("input, textarea")) return;
  const input = document.querySelector(".search input");
  if (input) { e.preventDefault(); input.focus(); }
});

// Theme toggle (remembered per browser)
const root = document.documentElement;
try {
  const saved = localStorage.getItem("alphyx-theme");
  if (saved) root.dataset.theme = saved;
} catch (_) {}
document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = isDark ? "light" : "dark";
    try { localStorage.setItem("alphyx-theme", root.dataset.theme); } catch (_) {}
  });
});

// Price chart: <svg class="price-chart" id="X" data-chart="SEED" data-last="318.62">
// Range buttons: <div data-range-for="X"><button data-range="1Y">; change label: <span data-range-chg="X">
document.querySelectorAll("[data-chart]").forEach((svg) => {
  // data-fmt="usd" formats axis and labels as whole dollars (portfolio values)
  // data-fmt="pts" formats as index points with no currency sign
  const usd = svg.dataset.fmt === "usd", isPts = svg.dataset.fmt === "pts";
  const nf = (v, d) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const axis = (v) => (usd ? `$${(v / 1000).toFixed(1)}k` : isPts ? nf(v, 0) : v.toFixed(2));
  const money = (v) => (usd ? `$${Math.round(v).toLocaleString("en-US")}` : isPts ? nf(v, 2) : `$${v.toFixed(2)}`);
  const ranges = { "1D": [78, 0.02], "5D": [60, 0.1], "1M": [44, 0.35], "6M": [90, 0.5], "YTD": [110, 0.55], "1Y": [120, 0.6], "5Y": [130, 0.9] };
  const chgEl = document.querySelector(`[data-range-chg="${svg.id}"]`);
  const padL = 8, padR = 56, padT = 14, padB = 16;
  let state = null;

  function draw(key) {
    const [n, d0] = ranges[key];
    const drift = usd || isPts ? d0 * 0.4 : d0; // portfolios and indices swing less than single stocks
    const last = parseFloat(svg.dataset.last);
    const raw = walk(svg.dataset.chart + key, n, drift);
    // rescale the walk so it ends exactly at the last price
    const startPx = last / (1 + drift * n / 120 + 0.02);
    const k = (last - startPx) / (raw[n - 1] - raw[0] || 1);
    const pts = raw.map((v) => startPx + (v - raw[0]) * k);
    const W = svg.clientWidth || 800, H = svg.clientHeight || 300;
    const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
    const x = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const y = (v) => padT + (1 - (v - min) / span) * (H - padT - padB);
    const up = pts[n - 1] >= pts[0];
    const col = up ? "var(--up)" : "var(--down)";
    const hex = up ? "#3a9aa3" : "#c8433a";
    const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const v = min + span * t, yy = y(v).toFixed(1);
      return `<line x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${W - padR + 8}" y="${+yy + 4}">${axis(v)}</text>`;
    }).join("");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs><linearGradient id="fill-${svg.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${hex}" stop-opacity="0.22"/><stop offset="1" stop-color="${hex}" stop-opacity="0"/></linearGradient></defs>
      ${ticks}
      <path d="${line} L${x(n - 1)},${H - padB} L${padL},${H - padB} Z" fill="url(#fill-${svg.id})"/>
      <path d="${line}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${x(n - 1)}" cy="${y(pts[n - 1])}" r="4" fill="${col}"/>
      <line class="hover-line" x1="0" x2="0" y1="${padT}" y2="${H - padB}" stroke="var(--text-3)" stroke-dasharray="3 3" visibility="hidden"/>
      <circle class="hover-dot" r="4" fill="${col}" stroke="var(--surface)" stroke-width="2" visibility="hidden"/>
      <text class="hover-label" x="0" y="${padT - 2}" visibility="hidden" style="fill:var(--text);font-weight:600"></text>`;
    state = { pts, x, y, n, W };
    if (chgEl) {
      const d = pts[n - 1] - pts[0], pct = (d / pts[0]) * 100;
      chgEl.className = `range-chg ${up ? "up" : "down"}`;
      chgEl.textContent = `${d >= 0 ? "+" : "−"}${money(Math.abs(d))} (${d >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(2)}%) · ${key}`;
    }
  }

  svg.addEventListener("pointermove", (e) => {
    if (!state) return;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * state.W;
    const i = Math.max(0, Math.min(state.n - 1, Math.round(((px - padL) / (state.W - padL - padR)) * (state.n - 1))));
    const hx = state.x(i), hy = state.y(state.pts[i]);
    const hl = svg.querySelector(".hover-line"), hd = svg.querySelector(".hover-dot"), lb = svg.querySelector(".hover-label");
    hl.setAttribute("x1", hx); hl.setAttribute("x2", hx);
    hd.setAttribute("cx", hx); hd.setAttribute("cy", hy);
    lb.textContent = money(state.pts[i]);
    lb.setAttribute("x", Math.max(padL, Math.min(hx - 24, state.W - padR - 56)));
    [hl, hd, lb].forEach((el) => el.setAttribute("visibility", "visible"));
  });
  svg.addEventListener("pointerleave", () => {
    svg.querySelectorAll(".hover-line, .hover-dot, .hover-label").forEach((el) => el.setAttribute("visibility", "hidden"));
  });

  let current = "1Y";
  document.querySelectorAll(`[data-range-for="${svg.id}"] [data-range]`).forEach((b) => {
    b.addEventListener("click", () => {
      current = b.dataset.range;
      b.parentElement.querySelectorAll("[data-range]").forEach((o) => o.setAttribute("aria-pressed", o === b));
      draw(current);
    });
  });
  addEventListener("resize", () => draw(current));
  svg.addEventListener("chart:redraw", () => draw(current));
  draw(current);
});
