#!/usr/bin/env python3
"""Fetch market data from Financial Modeling Prep (FMP) into data/live/ for the Alphyx site.

The site reads data/live/*.json when present and falls back to demo data otherwise.
data/live/ is git-ignored: free-plan data is for personal use and must not be published.

Usage
  python3 scripts/fetch_fmp.py                 # prices for every stock + one batch of fundamentals
  python3 scripts/fetch_fmp.py --prices        # prices only (about 36 calls)
  python3 scripts/fetch_fmp.py --fundamentals  # next batch of fundamentals only
  python3 scripts/fetch_fmp.py --symbols NVDA,AAPL --fundamentals   # specific stocks
  python3 scripts/fetch_fmp.py --mock tests/fmp-fixtures --out /tmp/x   # offline test, no key needed

API key: set FMP_API_KEY in the environment, or put the line FMP_API_KEY=... in .env.local
(git-ignored). The key is sent only to financialmodelingprep.com.

Free plan: 250 calls/day. A daily budget (default 240) is tracked in data/live/_usage.json and the
script stops before exceeding it. Prices cost 1 call per stock (+4 indices); fundamentals cost
8 calls per stock and rotate through the list in batches.
"""
import argparse, datetime as dt, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://financialmodelingprep.com/stable"
INDICES = {"^GSPC": "S&P 500", "^IXIC": "Nasdaq", "^DJI": "Dow", "^RUT": "Russell 2000"}
FUND_CALLS_PER_STOCK = 8


class BudgetExceeded(Exception):
    pass


class PlanRestricted(Exception):
    pass


def load_key():
    key = os.environ.get("FMP_API_KEY", "").strip()
    env = ROOT / ".env.local"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            if line.strip().startswith("FMP_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"').strip("'")
    return key


def stock_symbols():
    """The site's stock list lives in assets/stocks.js; read tickers from it so there is one source."""
    text = (ROOT / "assets" / "stocks.js").read_text()
    block = text.split("const STOCKS = [", 1)[1].split("];", 1)[0]
    return re.findall(r'\bs:\s*"([A-Z.]+)"', block)


class Client:
    def __init__(self, key, out, budget, mock=None):
        self.key, self.out, self.budget, self.mock = key, out, budget, mock
        self.usage_file = out / "_usage.json"
        today = dt.date.today().isoformat()
        usage = json.loads(self.usage_file.read_text()) if self.usage_file.exists() else {}
        self.calls = usage.get("calls", 0) if usage.get("date") == today else 0
        self.today = today
        self.restricted = set()

    def save_usage(self):
        self.usage_file.write_text(json.dumps({"date": self.today, "calls": self.calls}))

    def get(self, path, **params):
        if self.calls >= self.budget:
            raise BudgetExceeded(f"daily budget of {self.budget} calls reached")
        self.calls += 1
        if self.mock:
            return self._mock(path, params)
        q = urllib.parse.urlencode({**params, "apikey": self.key})
        url = f"{BASE}/{path}?{q}"
        for attempt in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "alphyx-data/1.0"}), timeout=20) as r:
                    data = json.loads(r.read().decode())
                break
            except urllib.error.HTTPError as e:
                body = e.read().decode(errors="replace")[:200]
                if e.code in (401, 402, 403):
                    self.restricted.add(path)
                    raise PlanRestricted(f"{path}: HTTP {e.code} {body}")
                if e.code == 429 and attempt < 2:
                    time.sleep(5 * (attempt + 1))
                    continue
                raise RuntimeError(f"{path}: HTTP {e.code} {body}")
            except urllib.error.URLError as e:
                if attempt < 2:
                    time.sleep(2)
                    continue
                raise RuntimeError(f"{path}: {e.reason}")
        if isinstance(data, dict) and "Error Message" in data:
            msg = data["Error Message"]
            if "premium" in msg.lower() or "subscription" in msg.lower() or "plan" in msg.lower():
                self.restricted.add(path)
                raise PlanRestricted(f"{path}: {msg[:160]}")
            raise RuntimeError(f"{path}: {msg[:160]}")
        return data

    def _mock(self, path, params):
        """Offline mode: read <mock>/<endpoint>.json and stamp it with the requested symbol."""
        f = self.mock / (path.replace("/", "_") + ".json")
        if not f.exists():
            raise PlanRestricted(f"{path}: no fixture")
        sym = params.get("symbol", "")
        seed = sum(ord(c) for c in sym) % 40
        data = json.loads(f.read_text())
        rows = data if isinstance(data, list) else [data]
        for row in rows:
            if "symbol" in row:
                row["symbol"] = sym
            if path == "profile":
                row["price"] = round(row["price"] * (0.4 + seed / 25), 2)
                row["companyName"] = f"{sym} (mock)"
        return rows


def num(v):
    try:
        return None if v is None else float(v)
    except (TypeError, ValueError):
        return None


def first(row, *names):
    for n in names:
        if row.get(n) is not None:
            return row[n]
    return None


def fetch_prices(c, symbols, quotes, log):
    for sym in symbols:
        try:
            rows = c.get("profile", symbol=sym)
        except PlanRestricted as e:
            log(f"  {sym} profile skipped: {e}")
            continue
        if not rows:
            log(f"  {sym}: no profile returned")
            continue
        p = rows[0]
        lo, hi = (p.get("range") or "-").split("-", 1) if "-" in (p.get("range") or "") else (None, None)
        q = quotes["stocks"].setdefault(sym, {})
        q.update({
            "name": p.get("companyName"), "px": num(p.get("price")), "chg": num(p.get("changePercentage")),
            "chgAbs": num(p.get("change")), "cap": (num(p.get("marketCap")) or 0) / 1e9,
            "vol": num(p.get("volume")), "avgVol": num(p.get("averageVolume")),
            "yearLow": num(lo), "yearHigh": num(hi), "beta": num(p.get("beta")),
            "exchange": p.get("exchange"), "sector": p.get("sector"), "industry": p.get("industry"),
            "desc": p.get("description"), "employees": p.get("fullTimeEmployees"),
            "hq": ", ".join(x for x in (p.get("city"), p.get("state") or p.get("country")) if x),
            "priceAsOf": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        })
    for idx, label in INDICES.items():
        try:
            rows = c.get("quote", symbol=idx)
        except PlanRestricted as e:
            log(f"  index {idx} skipped: {e}")
            continue
        if rows:
            r = rows[0]
            quotes["indices"][label] = {"px": num(r.get("price")), "chg": num(r.get("changePercentage")), "chgAbs": num(r.get("change"))}


def trim_statement(rows, fields):
    out = []
    for r in rows or []:
        item = {"date": r.get("date"), "fy": r.get("fiscalYear"), "period": r.get("period")}
        for key, names in fields.items():
            item[key] = num(first(r, *names))
        out.append(item)
    return out


def fetch_fundamentals(c, sym, log):
    """8 calls. Each piece is optional: a restricted or failing endpoint leaves that piece out."""
    d = {"symbol": sym, "asOf": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")}

    def grab(key, path, **params):
        try:
            d[key] = c.get(path, symbol=sym, **params)
        except PlanRestricted as e:
            log(f"  {sym} {path} restricted on this plan")
        except RuntimeError as e:
            log(f"  {sym} {path} failed: {e}")

    grab("ratios", "ratios-ttm")
    grab("income", "income-statement", limit=5)
    grab("balance", "balance-sheet-statement", limit=5)
    grab("cash", "cash-flow-statement", limit=5)
    grab("earnings", "earnings", limit=12)
    grab("dividends", "dividends", limit=24)
    grab("pt", "price-target-consensus")
    grab("grades", "grades-consensus")

    r = (d.get("ratios") or [{}])[0]
    d["ratios"] = {
        "pe": num(r.get("priceToEarningsRatioTTM")), "peg": num(r.get("priceToEarningsGrowthRatioTTM")),
        "ps": num(r.get("priceToSalesRatioTTM")), "pfcf": num(r.get("priceToFreeCashFlowRatioTTM")),
        "evEbitda": num(r.get("enterpriseValueMultipleTTM")), "ev": num(r.get("enterpriseValueTTM")),
        "yield": num(r.get("dividendYieldTTM")), "payout": num(r.get("dividendPayoutRatioTTM")),
        "eps": num(r.get("netIncomePerShareTTM")), "dps": num(r.get("dividendPerShareTTM")),
        "grossMargin": num(r.get("grossProfitMarginTTM")), "netMargin": num(r.get("netProfitMarginTTM")),
        "debtEquity": num(r.get("debtToEquityRatioTTM")),
    } if r else {}
    d["income"] = trim_statement(d.get("income"), {
        "revenue": ["revenue"], "grossProfit": ["grossProfit"], "operatingIncome": ["operatingIncome"],
        "netIncome": ["netIncome"], "eps": ["epsDiluted", "epsdiluted", "eps"]})
    d["balance"] = trim_statement(d.get("balance"), {
        "cash": ["cashAndCashEquivalents"], "assets": ["totalAssets"], "debt": ["totalDebt"],
        "equity": ["totalStockholdersEquity", "totalEquity"]})
    d["cash"] = trim_statement(d.get("cash"), {
        "ocf": ["operatingCashFlow", "netCashProvidedByOperatingActivities"], "capex": ["capitalExpenditure"],
        "fcf": ["freeCashFlow"], "dividends": ["commonDividendsPaid", "netDividendsPaid", "dividendsPaid"],
        "buybacks": ["commonStockRepurchased"]})
    d["earnings"] = [{"date": e.get("date"), "epsActual": num(e.get("epsActual")), "epsEst": num(e.get("epsEstimated")),
                      "revActual": num(e.get("revenueActual")), "revEst": num(e.get("revenueEstimated"))} for e in d.get("earnings") or []]
    d["dividends"] = [{"ex": v.get("date"), "pay": v.get("paymentDate"), "amount": num(first(v, "adjDividend", "dividend")),
                       "freq": v.get("frequency")} for v in d.get("dividends") or []]
    pt = (d.get("pt") or [{}])[0]
    d["pt"] = {"high": num(pt.get("targetHigh")), "low": num(pt.get("targetLow")), "avg": num(first(pt, "targetConsensus", "targetMedian"))} if pt else {}
    g = (d.get("grades") or [{}])[0]
    d["grades"] = {k: int(g.get(k) or 0) for k in ("strongBuy", "buy", "hold", "sell", "strongSell")} if g else {}
    if g.get("consensus"):
        d["grades"]["consensus"] = g["consensus"]
    return d


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--prices", action="store_true", help="fetch prices only")
    ap.add_argument("--fundamentals", action="store_true", help="fetch the next fundamentals batch only")
    ap.add_argument("--batch", type=int, default=8, help="stocks per fundamentals run (8 calls each, default 8)")
    ap.add_argument("--symbols", help="comma-separated tickers instead of the full list / rotation")
    ap.add_argument("--budget", type=int, default=240, help="max calls per day (free plan allows 250)")
    ap.add_argument("--out", default=str(ROOT / "data" / "live"), help="output folder (default data/live)")
    ap.add_argument("--mock", help="folder of fixture JSON files: run offline without a key")
    a = ap.parse_args()
    do_prices = a.prices or not a.fundamentals
    do_fund = a.fundamentals or not a.prices

    key = load_key()
    if not key and not a.mock:
        sys.exit("No API key. Set FMP_API_KEY or add FMP_API_KEY=... to .env.local (see DATA.md).")
    out = Path(a.out)
    (out / "stocks").mkdir(parents=True, exist_ok=True)
    c = Client(key, out, a.budget, Path(a.mock) if a.mock else None)
    log = lambda m: print(m, flush=True)

    all_syms = stock_symbols()
    picked = [s.strip().upper() for s in a.symbols.split(",")] if a.symbols else None
    qfile = out / "quotes.json"
    quotes = json.loads(qfile.read_text()) if qfile.exists() else {"stocks": {}, "indices": {}}
    quotes.setdefault("indices", {})
    state_file = out / "_state.json"
    state = json.loads(state_file.read_text()) if state_file.exists() else {"next": 0}

    try:
        if do_prices:
            log(f"Prices for {len(picked or all_syms)} stocks + {len(INDICES)} indices…")
            fetch_prices(c, picked or all_syms, quotes, log)
        if do_fund:
            if picked:
                batch = picked
            else:
                room = max(0, (a.budget - c.calls) // FUND_CALLS_PER_STOCK)
                n = min(a.batch, room, len(all_syms))
                start = state["next"] % len(all_syms)
                batch = [all_syms[(start + i) % len(all_syms)] for i in range(n)]
            log(f"Fundamentals for {', '.join(batch) or 'none (budget)'}…")
            for i, sym in enumerate(batch):
                d = fetch_fundamentals(c, sym, log)
                (out / "stocks" / f"{sym}.json").write_text(json.dumps(d, separators=(",", ":")))
                if not picked:
                    state["next"] = (state["next"] + 1) % len(all_syms)
    except BudgetExceeded as e:
        log(f"Stopped: {e}. Run again tomorrow.")
    finally:
        c.save_usage()
        state_file.write_text(json.dumps(state))

    # Fold the latest valuation ratios into quotes.json so list pages need only one file
    for f in (out / "stocks").glob("*.json"):
        d = json.loads(f.read_text())
        r = d.get("ratios") or {}
        q = quotes["stocks"].setdefault(d["symbol"], {})
        q["pe"] = r.get("pe")
        q["yld"] = (r["yield"] * 100) if r.get("yield") is not None else q.get("yld")
        q["fundAsOf"] = d.get("asOf")
    quotes["meta"] = {
        "source": "Financial Modeling Prep" + (" (MOCK)" if a.mock else ""),
        "updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        "stocks": len(quotes["stocks"]), "fundamentals": len(list((out / "stocks").glob("*.json"))),
        "restricted": sorted(c.restricted),
    }
    qfile.write_text(json.dumps(quotes, separators=(",", ":")))
    log(f"Done. {c.calls} calls used today (budget {a.budget}). Wrote {qfile.relative_to(out.parent) if out.parent in qfile.parents else qfile}.")
    if c.restricted:
        log(f"Not available on this plan: {', '.join(sorted(c.restricted))}")


if __name__ == "__main__":
    main()
