# Sugo – money monitoring

Sugo is a mobile-first money tracker with an **AI analyst** that tells you whether your income and spending are *healthy or not*, a **50 / 20 / 15 / 10 / 5 budget plan** compared with your real monthly data, savings pockets, a wish list with photos, and a tracker for *hutang / PayLater / KPR / credit*.

Plain HTML + CSS + JavaScript. **No build step, no dependencies, no server.** All data stays on your device (localStorage). Works offline (PWA).

## Run it

```bash
# option 1 – just open index.html in a browser
# option 2 – local server
node serve.js                # http://localhost:8765
```

### Deploy on GitHub Pages
1. Upload **every file** from this folder to the **root** of your repository (all files side by side – there are no sub-folders on purpose).
2. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`** → Save.
3. Open `https://<user>.github.io/<repo>/` after about a minute.

Quickest alternative: upload only **`sugo-standalone.html`** and rename it to `index.html` – the whole app is in that one file.
If a file is missing, Sugo shows which one instead of a blank page.

## Features

| Area | What it does |
| --- | --- |
| **Home** | Total balance (tap to split by bank / e-wallet / cash), today's expense with a daily spend limit meter, savings, wish list, AI health chip, debts. Quick actions: **Add**, **Transfer**, **Request**. |
| **Daily tracking** | Income & expense with payment method **Cash / Debit / QR / Bank transfer + your own methods**, category, account, date & time. |
| **Categories** | Built-in categories plus **your own** (expense or income), grouped under **Bank / E-wallet / Cash** and mapped to a plan bucket (needs / fun / charity). Create them from the category picker ("+ New category…") or manage them in Settings. |
| **Salary & payday** | Nothing is asked on first launch. Set salary, **payday (day of month)** and **Manual** or **Automatic** in Settings. Automatic adds your salary as income on every payday (starting from the next one, catches up missed paydays, never duplicates). Day 31 = last day of short months. |
| **Balances** | Any number of accounts – banks, e-wallets, cash – added manually. Transfers between them. |
| **Plan vs real** | Monthly salary × **50 % needs** (rent, food, bills) · **20 % saving** · **15 % emergency** · **10 % charity** · **5 % fun**. Two pie charts (plan vs real) + per-bucket bars for any month. Expense and income category pies too. |
| **AI analyst** | Scores the month 0–100 → *Healthy / Needs attention / Unhealthy*, lists findings and concrete **how-to-improve** suggestions (amounts included). Also flags daily-limit breaches, debt load (>30 % of income) and overdue debts. |
| **Savings** | Multiple saving methods (Sea Bank, Cash, … added manually), deposits/withdrawals, optional debit from an account, history + growth line. Mark deposits as *Savings* or *Emergency*. |
| **Wish list** | Name, target, where to buy and a **motivation photo** (resized on-device). Add money towards a wish; it counts as saving. |
| **Debts** | *Hutang, PayLater, KPR, Credit, Other*, shown as **Name – Rp – date**. Partial payments, overdue tags, "Request" for money others owe you. |
| **Settings** | 1 Language (English / Bahasa Indonesia) · 2 Save & load profile (JSON file) · 3 Reset (needs an "I agree" tick) · 4 Currency symbol · 5 Run diagnostics · 6 Copy bug report & undo last fix. |

### How the AI analyst works
It is an **on-device rule engine** (`js/analyst.js`) – no network, no data leaves your phone. Score = needs (30) + saving (25) + emergency (15) + charity (10) + fun (10) + cash-flow (10). Savings goals are judged gently early in the current month. Findings are language-independent ids that the UI translates (`f_*` / `s_*` keys in `js/i18n.js`). If you want an LLM, call your model with the object returned by `Sugo.analyst.analyze(state, 'YYYY-MM')`.

### Diagnostics agent
Settings → **Run diagnostics** (also runs quietly once a day):

* storage read/write, data integrity, plan = 100 %, translation parity, DOM skeleton
* renders **every page** and fails on `undefined` / `NaN`, or buttons without handlers
* balances, chart edge cases, analyst sanity, amount parser, storage size, runtime errors
* **auto-repairs** broken data (bad amounts, dangling accounts, duplicate ids, corrupt images…) after saving an **undo snapshot**, then re-verifies

**Copy bug report** puts a plain-text report (counts only, no money data) on the clipboard; **Undo last fix** restores the exact pre-fix state.

## Project layout (flat – everything in one folder)

```
index.html  style.css  sw.js  manifest.webmanifest  icon.svg
util.js  i18n.js  model.js  analyst.js     pure logic (also run by Node tests)
store.js  charts.js  ui.js  flows.js        persistence, SVG charts, sheets/forms
views-main.js  views-chart-settings.js      pages
diagnostics.js  app.js                      agent, router
core.test.js  e2e.py                        unit tests (Node) + browser test (Playwright)
serve.js  build-standalone.js               dev server, single-file builder
```

## Tests

```bash
npm test                         # 20 unit tests, Node >= 18, no installs
node serve.js 8765 &             # then:
pip install playwright && python -m playwright install chromium
python3 e2e.py                   # ~86 browser checks (set CHROME=/path/to/chrome to use an installed browser)
npm run build                    # regenerate sugo-standalone.html after editing code
```

## Notes
* Data lives in the browser's localStorage – use **Save profile** for backups.
* Amounts accept `1.500.000`, `1,500,000` or `12.5`.
* The mockups showed both `$` and `Rp.`; the symbol is a setting (default `Rp.`).

MIT licensed.
