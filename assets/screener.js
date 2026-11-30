// Alphyx Insights — stock screener (client-side, sample data from stocks.js)

// ───────── Presets ─────────
const PRESETS = {
  top:      { label: "Top-rated stocks",     rating: "4.5" },
  growth:   { label: "Top growth",           rating: "3.5", factor: "0", minGrade: "11" },
  value:    { label: "Undervalued quality",  factor: "2", minGrade: "8", peMax: "20" },
  dividend: { label: "Yield with safety",    yieldMin: "2.5", rating: "2.5" },
  momentum: { label: "Momentum leaders",     factor: "3", minGrade: "11" },
  avoid:    { label: "Stocks to avoid",      ratingMax: "2.5" },
};

// ───────── State / DOM ─────────
const form = document.getElementById("filters-form");
const tbody = document.getElementById("scr-body");
const countEl = document.getElementById("scr-count");
const nameEl = document.getElementById("scr-name");
let sort = { key: "score", dir: -1 };

function readFilters() {
  const f = new FormData(form);
  return {
    q: (f.get("q") || "").trim().toLowerCase(),
    sectors: f.getAll("sector"),
    cap: f.get("cap"),
    rating: parseFloat(f.get("rating") || 0),
    ratingMax: parseFloat(f.get("ratingMax") || 6),
    peMax: parseFloat(f.get("peMax")) || Infinity,
    yieldMin: parseFloat(f.get("yieldMin")) || 0,
    factor: f.get("factor"),
    minGrade: parseInt(f.get("minGrade") || 0, 10),
  };
}

function matches(st, f) {
  if (f.q && !st.s.toLowerCase().includes(f.q) && !st.n.toLowerCase().includes(f.q)) return false;
  if (f.sectors.length && !f.sectors.includes(st.sec)) return false;
  if (f.cap === "mega" && st.cap < 200) return false;
  if (f.cap === "large" && (st.cap < 10 || st.cap >= 200)) return false;
  if (f.cap === "mid" && (st.cap < 2 || st.cap >= 10)) return false;
  if (f.cap === "small" && st.cap >= 2) return false;
  if (st.score < f.rating || st.score >= f.ratingMax) return false;
  if (f.peMax !== Infinity && (st.pe == null || st.pe > f.peMax)) return false;
  if (st.yld < f.yieldMin) return false;
  if (f.factor !== "" && f.factor != null && GRADE_RANK[st.g[+f.factor]] < f.minGrade) return false;
  return true;
}

function sortValue(st, key) {
  if (key.startsWith("g")) return GRADE_RANK[st.g[+key.slice(1)]];
  if (key === "pe") return st.pe ?? Infinity * sort.dir; // "—" rows always sort last
  return st[key];
}

function render() {
  const f = readFilters();
  const rows = STOCKS.filter((st) => matches(st, f)).sort((a, b) => {
    const va = sortValue(a, sort.key), vb = sortValue(b, sort.key);
    return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * sort.dir;
  });
  countEl.textContent = `${rows.length} ${rows.length === 1 ? "stock" : "stocks"}`;
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="12" class="empty">No stocks match these filters. Try loosening one.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((st) => {
    const [lbl, cls] = ratingLabel(st.score);
    const up = st.chg >= 0;
    return `<tr>
      <td class="l"><a href="symbol.html?s=${st.s}"><b>${st.s}</b></a><small>${st.n} · ${st.sec}</small></td>
      <td>${fmtPx(st.px)}</td>
      <td class="${up ? "up" : "down"}">${up ? "+" : "−"}${Math.abs(st.chg).toFixed(2)}%</td>
      <td>${fmtCap(st.cap)}</td>
      <td>${st.pe == null ? "—" : st.pe.toFixed(1) + "x"}</td>
      <td>${st.yld ? st.yld.toFixed(2) + "%" : "—"}</td>
      <td><span class="rating ${cls}">${lbl}</span> <span class="mono" style="margin-left:4px">${st.score.toFixed(2)}</span></td>
      ${st.g.map((g) => `<td class="grade"><b class="${gradeClass(g)}">${pretty(g)}</b></td>`).join("")}
    </tr>`;
  }).join("");
}

// Sorting
document.querySelectorAll(".scr-table th[data-key] button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const th = btn.parentElement, key = th.dataset.key;
    sort = sort.key === key ? { key, dir: -sort.dir } : { key, dir: th.classList.contains("l") ? 1 : -1 };
    document.querySelectorAll(".scr-table th").forEach((h) => h.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort", sort.dir === 1 ? "ascending" : "descending");
    document.getElementById("scr-sort").textContent = `· sorted by ${th.title || btn.textContent}, ${sort.dir === 1 ? "low to high" : "high to low"}`;
    render();
  });
});

// Filters
form.addEventListener("input", () => { setPreset(null); render(); });
form.addEventListener("submit", (e) => e.preventDefault());
form.addEventListener("reset", () => setTimeout(() => { setPreset(null); render(); }));

function setPreset(key) {
  document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.preset === key));
  nameEl.textContent = key ? PRESETS[key].label : "Custom screen";
}
document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = PRESETS[btn.dataset.preset];
    form.reset();
    setTimeout(() => {
      for (const [k, v] of Object.entries(p)) {
        if (k === "label") continue;
        const el = form.elements[k];
        if (el) el.value = v;
      }
      setPreset(btn.dataset.preset);
      render();
    });
  });
});

// CSV export of current results
document.getElementById("scr-export").addEventListener("click", () => {
  const f = readFilters();
  const rows = STOCKS.filter((st) => matches(st, f));
  const head = ["Symbol", "Company", "Sector", "Price", "Change %", "Market cap ($B)", "Fwd P/E", "Yield %", "Alphyx Rating", ...FACTORS];
  const csv = [head, ...rows.map((st) => [st.s, `"${st.n}"`, st.sec, st.px, st.chg, st.cap, st.pe ?? "", st.yld, st.score, ...st.g])]
    .map((r) => r.join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "alphyx-screen.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

// Filters start collapsed on narrow screens so results are visible first
const filtersPanel = document.querySelector(".filters");
if (matchMedia("(max-width: 1080px)").matches) filtersPanel.open = false;

// Open the first preset if the URL asks for one: screener.html#top
const initial = location.hash.slice(1);
if (PRESETS[initial]) document.querySelector(`[data-preset="${initial}"]`)?.click();
else { setPreset("top"); form.elements.rating.value = "4.5"; render(); }
