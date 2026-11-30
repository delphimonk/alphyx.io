# Market data (Financial Modeling Prep)

The site ships with demo data. `scripts/fetch_fmp.py` pulls real figures from
[Financial Modeling Prep](https://site.financialmodelingprep.com) into `data/live/`, and
`assets/live.js` swaps them in when you view the site locally.

**Free plan = personal use.** FMP's free plan doesn't allow showing its data on a public
website, so `data/live/` and `.env.local` are git-ignored and alphyx.io keeps showing demo data.
See "Publishing" below for when that changes.

## One-time setup

1. Create a free account at financialmodelingprep.com and copy your API key from the dashboard.
2. Save it to `.env.local` without pasting it anywhere else (it won't echo or enter shell history):

   ```bash
   read -rs "k?FMP API key: " && printf 'FMP_API_KEY=%s\n' "$k" > .env.local && unset k && chmod 600 .env.local
   ```

   (That's zsh syntax. In bash use `read -rsp "FMP API key: " k` instead of `read -rs "k?FMP API key: "`.)

## Fetch data

From the `alphyxinsights.com` folder:

```bash
python3 scripts/fetch_fmp.py
```

- **Prices** for all 32 stocks and 4 indices: about 36 calls.
- **Fundamentals** (ratios, statements, earnings, dividends, price targets, analyst ratings) for the
  next 8 stocks in rotation: about 64 calls. Run it daily and every stock is refreshed every 4 days.
- A daily budget (240 of the free 250 calls) is tracked in `data/live/_usage.json`; the script stops
  before going over. `--budget`, `--batch`, `--prices`, `--fundamentals` and `--symbols NVDA,AAPL`
  adjust what it does. `python3 scripts/fetch_fmp.py --help` lists everything.
- Endpoints the plan doesn't include are skipped and listed at the end of the run.

## View it

```bash
python3 -m http.server 4810
```

Then open http://localhost:4810. Pages show a green **Live · FMP** tag where their figures come from
FMP. Add `?data=demo` to any URL to compare with demo data, and `?data=auto` to switch back.
(Opening the HTML files directly with file:// won't load live data; use the local server.)

## What is live, and what is still demo

| Live from FMP | Still demo |
|---|---|
| Prices, change, market cap, volume, 52-week range, beta | Alphyx Ratings and factor grades (your model) |
| Trailing P/E, PEG, P/S, EV/EBITDA, P/FCF, dividend yield, payout | Dividend safety grade |
| Annual income statement, balance sheet, cash flow | Analysis articles, news headlines, authors |
| Earnings history (estimate vs. actual) and next report date | Price chart history, sector heatmap, breadth |
| Dividend history and next ex-date | Homepage feature cards and article page figures |
| Analyst price targets and rating counts | ETF data |
| Company description, industry, HQ, employees | |
| Index levels in the market strip (if the plan allows) | |

## Offline test (no key needed)

```bash
python3 scripts/fetch_fmp.py --mock tests/fmp-fixtures --out /tmp/alphyx-mock
```

The fixtures in `tests/fmp-fixtures/` copy FMP's documented example responses.

## Publishing (later, on a plan that allows display)

1. Add the key as a repository secret: `gh secret set FMP_API_KEY` (it prompts; nothing is echoed).
2. Set the repository variable `PUBLISH_LIVE_DATA` to `true`.
3. Set `LIVE_ON_PUBLIC_SITE = true` at the top of `assets/live.js`, then commit and push.

`.github/workflows/market-data.yml` then refreshes and publishes the data every 2 hours during
US market hours. Until step 2 is done, the workflow does nothing.
