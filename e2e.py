"""End-to-end test in a real browser.  Needs: pip install playwright (+ a Chromium/Chrome).
Run:  python3 -m http.server 8765 &  then  python3 e2e.py   (set CHROME=/path/to/chrome if needed)"""
import os, sys, json, base64, tempfile
from playwright.sync_api import sync_playwright

URL = os.environ.get('SUGO_URL', 'http://localhost:8765/index.html')
CHROME = os.environ.get('CHROME')
errors, fails, passed = [], [], 0

def check(name, cond, extra=''):
    global passed
    if cond: passed += 1; print('  ok  ' + name)
    else: fails.append(name); print('FAIL  ' + name + ' ' + str(extra))

PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC')

with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if CHROME: kw['executable_path'] = CHROME
    b = p.chromium.launch(**kw)
    ctx = b.new_context(viewport={'width': 430, 'height': 900}, timezone_id='Asia/Jakarta', accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'])
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
    view = lambda: pg.inner_text('#view')
    state = lambda: pg.evaluate('Sugo.store.get()')
    sheet_submit = lambda: pg.click('.sheet button[type=submit]')
    def route(r): pg.evaluate(f"location.hash='#/{r}'"); pg.wait_for_timeout(150)

    pg.goto(URL); pg.wait_for_timeout(400)
    check('welcome sheet shows on first run', pg.locator('.sheet').count() == 1)
    check('welcome does NOT ask for the monthly salary', pg.locator('.sheet [name=amount]').count() == 0 and 'salary' not in pg.inner_text('.sheet').lower().replace('salary and payday can be set later', ''))
    sheet_submit(); pg.wait_for_timeout(200)
    check('start fresh: onboarded, salary still unset', state()['settings']['onboarded'] and state()['settings']['salary'] == 0 and pg.locator('.sheet').count() == 0)
    check('fresh home shows zero balance', 'Rp. 0' in view())

    # accounts
    pg.click('.card.blue'); pg.click('[data-act=addAcc]')
    pg.fill('.sheet [name=name]', 'BCA'); pg.fill('.sheet [name=amount]', '5000000'); sheet_submit()
    pg.click('[data-act=addAcc]'); pg.fill('.sheet [name=name]', 'Gopay'); pg.click('.sheet [data-seg=type] [data-v=ewallet]'); sheet_submit()
    st = state(); acc = {a['name']: a['id'] for a in st['accounts']}
    check('accounts added (bank + e-wallet + default cash)', set(acc) == {'Cash', 'BCA', 'Gopay'})
    check('total balance 5,000,000', 'Rp. 5,000,000' in view())
    check('E-wallet type was really selected for Gopay', next(a for a in st['accounts'] if a['name'] == 'Gopay')['type'] == 'ewallet')
    pg.click('[data-act=addAcc]')
    for ty in ['ewallet', 'cash', 'bank']:
        pg.click(f'.sheet [data-seg=type] [data-v={ty}]')
        check(f'account type button "{ty}" selects it', pg.evaluate("document.querySelector('.sheet [name=type]').value") == ty and pg.locator(f'.sheet [data-seg=type] [data-v={ty}].on').count() == 1)
    pg.click('.sheet [data-close]')
    rows = pg.evaluate("""() => [...document.querySelectorAll('.acc-row')].map(r => ({ i: r.querySelector('i').getBoundingClientRect().left, b: r.querySelector('b').getBoundingClientRect().left, n: r.querySelector('.acc-name').getBoundingClientRect().left }))""")
    check('colons and amounts line up in the account list', len(rows) == 3 and len({round(r['i']) for r in rows}) == 1 and len({round(r['b']) for r in rows}) == 1 and len({round(r['n']) for r in rows}) == 1, rows)
    # hide balance (eye)
    pg.click('[data-act=toggleHide]'); pg.wait_for_timeout(100)
    hid = pg.inner_text('.card.blue')
    check('eye hides total and every account amount', '5,000,000' not in hid and hid.count('••••••') == 4 and state()['settings']['hideBalance'], hid)
    check('eye keeps the account list open (does not toggle the card)', pg.locator('.acc-row').count() == 3 and pg.get_attribute('[data-act=toggleHide]', 'aria-pressed') == 'true')
    pg.reload(); pg.wait_for_timeout(400)
    check('hidden balance persists after reload', '5,000,000' not in pg.inner_text('.card.blue') and '••••••' in pg.inner_text('.card.blue'))
    pg.click('[data-act=toggleHide]'); pg.wait_for_timeout(100)
    check('eye shows the balance again', 'Rp. 5,000,000' in pg.inner_text('.card.blue') and not state()['settings']['hideBalance'])
    # minimize today's expense card
    check('expense card starts expanded', pg.locator('.card.coral .limit-head').count() == 1)
    pg.click('[data-act=toggleExpense]'); pg.wait_for_timeout(100)
    check('expense card minimizes to title + amount', pg.locator('.card.coral .limit-head').count() == 0 and pg.locator('.card.coral .big-num').count() == 1 and state()['settings']['expenseCollapsed'])
    pg.reload(); pg.wait_for_timeout(400)
    check('minimized expense persists', pg.locator('.card.coral .mini-list').count() == 0)
    pg.click('[data-act=toggleExpense]'); pg.wait_for_timeout(100)
    check('expense card expands again', pg.locator('.card.coral .limit-head').count() == 1)

    # expense with custom method
    pg.click('[data-bar=add]'); pg.fill('.sheet [name=amount]', '25000'); pg.fill('.sheet [name=note]', 'Coffee')
    pg.click('.sheet [data-addm]'); pg.fill('.sheet >> nth=1 >> [name=v]', 'ShopeePay'); pg.click('.overlay >> nth=1 >> button[type=submit]')
    pg.select_option('.overlay >> nth=0 >> [name=account]', acc['BCA'])
    check('custom payment method chip selected', pg.locator('.overlay >> nth=0 >> .chip.on').inner_text() == 'ShopeePay')
    pg.click('.overlay >> nth=0 >> button[type=submit]'); pg.wait_for_timeout(150)
    st = state(); tx = st['tx'][0]
    check('expense stored with custom method + account', tx['amount'] == 25000 and tx['account'] == acc['BCA'] and tx['method'].startswith('m_'))
    check('home shows today expense and new balance', '-Rp. 25,000' in view() and 'Rp. 4,975,000' in view())

    # validation
    pg.click('[data-bar=add]'); sheet_submit()
    check('empty amount is rejected with message', pg.locator('.sheet .err').is_visible()); pg.click('.sheet [data-close]')

    # income
    pg.click('[data-bar=add]'); pg.click('.sheet [data-seg=kind] [data-v=income]')
    pg.fill('.sheet [name=amount]', '8000000'); pg.select_option('.sheet [name=account]', acc['BCA'])
    check('income categories swap in', 'Salary' in pg.inner_text('.sheet [name=cat]')); sheet_submit(); pg.wait_for_timeout(100)
    check('income increases balance', 'Rp. 12,975,000' in view())

    # transfer
    pg.click('[data-bar=transfer]'); pg.select_option('.sheet [name=from]', acc['BCA']); pg.select_option('.sheet [name=to]', acc['BCA'])
    pg.fill('.sheet [name=amount]', '100000'); sheet_submit()
    check('same-account transfer rejected', pg.locator('.sheet .err').is_visible())
    pg.select_option('.sheet [name=to]', acc['Gopay']); sheet_submit(); pg.wait_for_timeout(100)
    s = state()
    bal = lambda n: pg.evaluate(f"Sugo.model.accountBalance(Sugo.store.get(), '{acc[n]}')")
    check('transfer moves money, total unchanged', bal('BCA') == 12875000 and bal('Gopay') == 100000 and 'Rp. 12,975,000' in view())

    # request (owed to me) + debts
    pg.click('[data-bar=request]'); pg.fill('.sheet [name=name]', 'Andi'); pg.fill('.sheet [name=amount]', '200000'); pg.fill('.sheet [name=due]', '2026-12-20'); sheet_submit()
    route('debts'); pg.click('[data-act=addDebt]')
    pg.select_option('.sheet [name=type]', 'paylater'); pg.fill('.sheet [name=name]', 'Shopee PayLater'); pg.fill('.sheet [name=amount]', '350.000'); pg.fill('.sheet [name=due]', '2026-12-12'); sheet_submit(); pg.wait_for_timeout(100)
    check('debt row uses "Name – Rp – date" format', 'Shopee PayLater – Rp. 350,000 – Dec 12, 2026' in view().replace('\n', ' ').replace('  ', ' '), view()[:300])
    pg.click('[data-act=pay] >> nth=0'); pg.fill('.sheet [name=amount]', '100000'); pg.select_option('.sheet [name=account]', acc['BCA']); sheet_submit(); pg.wait_for_timeout(100)
    check('partial payment: remaining 250,000 and account debited', 'Rp. 250,000' in view() and bal('BCA') == 12775000)
    pg.click('[data-act=pay] >> nth=0'); pg.fill('.sheet [name=amount]', '999999999'); sheet_submit()
    check('overpaying is rejected', pg.locator('.sheet .err').is_visible()); pg.click('.sheet [data-close]')
    pg.click('[data-act=filter][data-k=kpr]'); check('type filter works (no KPR yet)', 'No debts' in view()); pg.click('[data-act=filter][data-k=all]')
    pg.click('[data-act=pay] >> nth=1') if False else None

    # savings with a manual method
    route('savings'); pg.click('[data-act=addSaving]'); pg.fill('.sheet [name=amount]', '1200000')
    pg.click('.sheet [data-addp]'); pg.fill('.overlay >> nth=1 >> [name=v]', 'Sea Bank'); pg.click('.overlay >> nth=1 >> button[type=submit]')
    pg.select_option('.overlay >> nth=0 >> [name=account]', acc['BCA']); pg.click('.overlay >> nth=0 >> button[type=submit]'); pg.wait_for_timeout(100)
    check('saving deposited into a manual method and debited from account', 'Sea Bank' in view() and 'Rp. 1,200,000' in view() and bal('BCA') == 11575000)
    pg.click('[data-act=addSaving]'); pg.click('.sheet [data-seg=dir] [data-v=wd]'); pg.fill('.sheet [name=amount]', '9999999'); sheet_submit()
    check('withdrawing more than saved is rejected', pg.locator('.sheet .err').is_visible()); pg.click('.sheet [data-close]')

    # wish list with image
    route('wish'); pg.click('.page-head [data-act=addWish]')
    path = os.path.join(tempfile.gettempdir(), 'pic.png'); open(path, 'wb').write(PNG)
    pg.set_input_files('.sheet [data-file]', path); pg.wait_for_selector('.sheet .img-pick img')
    pg.fill('.sheet [name=name]', 'Cineli bike'); pg.fill('.sheet [name=amount]', '5000000'); sheet_submit(); pg.wait_for_timeout(100)
    w = state()['wishes'][0]
    check('wish saved with motivation image', w['name'] == 'Cineli bike' and w['image'].startswith('data:image/jpeg;base64,') and pg.locator('.wish-img').count() == 1)
    pg.click('[data-act=openWish]'); pg.fill('.sheet [name=amount]', '1000000'); sheet_submit(); pg.wait_for_timeout(100)
    check('wish contribution shows 20%', '80% to go' in view())

    # ---- custom categories (grouped by bank / e-wallet) ----
    route('home'); pg.click('[data-bar=add]')
    opts = pg.evaluate("[...document.querySelectorAll('.sheet [name=cat] optgroup')].map(g => g.label)")
    check('category picker has a Bank group (built-in bank fee)', 'Bank' in opts, opts)
    pg.select_option('.sheet [name=cat]', '__new')
    check('"+ New category" opens the category form', pg.locator('.overlay').count() == 2 and 'New category' in pg.inner_text('.overlay >> nth=1'))
    pg.fill('.overlay >> nth=1 >> [name=name]', 'Gopay top-up fee'); pg.click('.overlay >> nth=1 >> [data-seg=group] [data-v=ewallet]'); pg.click('.overlay >> nth=1 >> [data-seg=bucket] [data-v=fun]')
    pg.click('.overlay >> nth=1 >> button[type=submit]'); pg.wait_for_timeout(150)
    check('new category is selected and listed under E-wallet', pg.evaluate("document.querySelector('.sheet [name=cat] option:checked').textContent") == 'Gopay top-up fee' and 'E-wallet' in pg.evaluate("[...document.querySelectorAll('.sheet [name=cat] optgroup')].map(g => g.label)"))
    pg.fill('.sheet [name=amount]', '2500'); pg.select_option('.sheet [name=account]', acc['Gopay']); sheet_submit(); pg.wait_for_timeout(120)
    cc = state()['categories']
    check('custom category stored with group + plan bucket and used by the transaction', len(cc) == 1 and cc[0]['group'] == 'ewallet' and cc[0]['bucket'] == 'fun' and state()['tx'][-1]['cat'] == cc[0]['id'])
    pg.click('[data-bar=add]'); pg.click('.sheet [data-seg=kind] [data-v=income]')
    pg.select_option('.sheet [name=cat]', '__new'); pg.fill('.overlay >> nth=1 >> [name=name]', 'Cashback'); pg.click('.overlay >> nth=1 >> [data-seg=group] [data-v=ewallet]')
    check('income category form has no plan-bucket picker', pg.locator('.overlay >> nth=1 >> [data-seg=bucket]').count() == 0)
    pg.click('.overlay >> nth=1 >> button[type=submit]'); pg.wait_for_timeout(100); pg.click('.overlay >> nth=0 >> [data-close]')
    check('income custom category saved', any(c['kind'] == 'income' and c['name'] == 'Cashback' for c in state()['categories']))
    route('settings'); check('settings lists custom categories', 'Gopay top-up fee' in view() and 'Cashback' in view())
    pg.click('[data-act=editCat] >> nth=0'); pg.fill('.sheet [name=name]', 'Top-up fee'); sheet_submit(); pg.wait_for_timeout(100)
    check('category can be renamed (transactions follow)', any(c['name'] == 'Top-up fee' for c in state()['categories']))
    pg.click('[data-act=editCat] >> nth=0'); pg.click('.sheet [data-del]'); pg.click('.overlay >> nth=1 >> button[type=submit]'); pg.wait_for_timeout(120)
    check('deleting a category moves its transactions to Other', all(c['name'] != 'Top-up fee' for c in state()['categories']) and state()['tx'][-1]['cat'] == 'other')
    route('home')

    # ---- salary & payday (manual or automatic) ----
    route('settings'); pg.click('[data-act=salary] >> nth=0')
    pg.fill('.sheet [name=amount]', '8.000.000'); pg.fill('.sheet [name=payday]', '99'); pg.select_option('.sheet [name=account]', acc['BCA']); sheet_submit()
    check('invalid payday rejected', pg.locator('.sheet .err').is_visible())
    pg.fill('.sheet [name=payday]', '1'); pg.click('.sheet [data-seg=mode] [data-v=auto]')
    check('automatic mode shows its explanation', pg.locator('.sheet [data-autohint]').is_visible())
    sheet_submit(); pg.wait_for_timeout(150)
    stt = state()['settings']; ntx = len(state()['tx'])
    check('salary amount, payday and auto mode saved', stt['salary'] == 8000000 and stt['payday'] == 1 and stt['salaryAuto'] and stt['salaryAccount'] == acc['BCA'] and 'day 1' in view())
    check('enabling does not back-fill (payday already passed this month)', len(state()['tx']) == ntx and stt['salaryLast'] == pg.evaluate("Sugo.util.monthKey(Date.now())"))
    before = bal('BCA')
    added = pg.evaluate("(() => { const d = new Date(); d.setMonth(d.getMonth() + 1, 2); d.setHours(10, 0, 0, 0); return Sugo.store.runSalary(d.getTime()); })()")
    after = bal('BCA'); autotx = [t for t in state()['tx'] if t.get('auto')]
    check('next payday: salary is added automatically to the chosen account', added == 1 and after == before + 8000000 and len(autotx) == 1 and autotx[0]['cat'] == 'salary')
    again = pg.evaluate("(() => { const d = new Date(); d.setMonth(d.getMonth() + 1, 2); d.setHours(11, 0, 0, 0); return Sugo.store.runSalary(d.getTime()); })()")
    check('running the payday check again never duplicates', again == 0 and len([t for t in state()['tx'] if t.get('auto')]) == 1)
    # manual mode + "add now"
    pg.click('[data-act=salary] >> nth=0'); pg.click('.sheet [data-seg=mode] [data-v=manual]'); sheet_submit(); pg.wait_for_timeout(100)
    check('can switch back to manual', not state()['settings']['salaryAuto'])
    pg.click('[data-act=salary] >> nth=0'); pg.click('.sheet [data-addnow]'); pg.wait_for_timeout(150)
    nowkey = 'salary-' + pg.evaluate("Sugo.util.monthKey(Date.now())")
    check('"Add this month\'s salary now" creates an income entry', any(t.get('auto') == nowkey and t['amount'] == 8000000 for t in state()['tx']))
    pg.click('[data-act=salary] >> nth=0'); pg.click('.sheet [data-addnow]'); pg.wait_for_timeout(100)
    check('adding this month\'s salary twice is blocked', len([t for t in state()['tx'] if t.get('auto') == nowkey]) == 1)
    pg.click('.sheet [data-close]'); route('home')

    # analytics page
    route('chart')
    check('analytics shows plan vs real donuts + AI analyst', pg.locator('svg.donut').count() == 2 and 'AI analyst' in view() and 'How to improve' in view())
    check('legend lists the five buckets', all(x in view() for x in ['Needs', 'Savings', 'Emergency', 'Charity', 'Fun']))
    pg.click('[data-act=setTab][data-k=expenses]'); check('expenses tab donut', pg.locator('svg.donut').count() == 1 and 'Food' in view())
    pg.click('[data-act=setTab][data-k=income]'); check('income tab', 'Salary' in view())
    pg.click('[data-act=prevMonth]'); check('month navigation', 'November 2026' in view())

    # cash flow
    route('cashflow'); check('cash flow shows today activity', 'Coffee' in view() and "Today's Activity" in view(), view()[:400])
    pg.click('[data-act=editTx] >> nth=0'); check('tapping a transaction opens edit sheet', pg.locator('.sheet [data-del]').count() == 1); pg.click('.sheet [data-close]')

    # settings: language, currency
    route('settings')
    pg.click('[data-act=setLang][data-k=id]'); pg.wait_for_timeout(100)
    check('language switch to Bahasa Indonesia', 'Pengaturan' in view() and 'Beranda' in pg.inner_text('#nav'))
    pg.click('[data-act=setLang][data-k=en]')
    pg.fill('input[data-chg=setCurrency]', '$'); pg.keyboard.press('Tab'); pg.wait_for_timeout(100); route('home')
    check('currency symbol change applies', '$' in view() and 'Rp.' not in view())
    route('settings'); pg.click('[data-act=preset][data-k="Rp."]')

    # export + import
    with pg.expect_download() as d: pg.click('[data-act=export]')
    f = d.value; fp = os.path.join(tempfile.gettempdir(), 'profile.json'); f.save_as(fp)
    prof = json.load(open(fp))
    check('profile export is valid JSON with state', prof['app'] == 'sugo' and len(prof['state']['tx']) >= 3 and f.suggested_filename.startswith('sugo-profile-'))
    before = len(state()['tx'])

    # reset needs the agree checkbox
    pg.click('[data-act=reset]')
    check('reset button disabled until agreed', pg.locator('.sheet button[type=submit]').is_disabled())
    pg.check('.sheet [name=agree]'); check('reset enabled after agreeing', pg.locator('.sheet button[type=submit]').is_enabled())
    sheet_submit(); pg.wait_for_timeout(200)
    check('reset wipes data', len(state()['tx']) == 0 and len(state()['accounts']) == 1 and not state()['settings']['onboarded'])
    check('welcome appears after reset', pg.locator('.sheet').count() == 1); pg.click('.sheet [data-close]')

    route('settings'); pg.set_input_files('#import-file', fp); pg.wait_for_selector('.sheet'); sheet_submit(); pg.wait_for_timeout(200)
    check('import restores the saved profile', len(state()['tx']) == before and state()['wishes'][0]['name'] == 'Cineli bike')
    bad = os.path.join(tempfile.gettempdir(), 'bad.json'); open(bad, 'w').write('{"hello": 1}')
    pg.set_input_files('#import-file', bad); pg.wait_for_timeout(200)
    check('invalid profile file is rejected', pg.locator('#toast.show').count() == 1 and len(state()['tx']) == before)

    # diagnostics agent: clean run, then corruption + auto fix + undo
    pg.click('[data-act=diag]'); pg.wait_for_timeout(300)
    rep = pg.evaluate("JSON.parse(localStorage.getItem('sugo.report.v1'))")
    check('diagnostics on clean data: no failures', rep['summary']['fail'] == 0 and rep['summary']['fixed'] == 0, rep['checks'])
    check('diagnostics report lists checks in UI', pg.locator('.report li').count() >= 10)
    pg.evaluate("""(() => { const s = Sugo.store.get();
      s.tx.push({id:'bad1', kind:'expense', amount:'oops', ts:1, account:'x', cat:'food', method:'cash'});
      s.tx.push({id:'bad2', kind:'expense', amount:1000, ts:Date.now(), account:'ghost', cat:'zzz', method:'qqq'});
      s.settings.currency = ''; })()""")
    n = len(state()['tx'])
    pg.click('[data-act=diag]'); pg.wait_for_timeout(300)
    rep = pg.evaluate("JSON.parse(localStorage.getItem('sugo.report.v1'))")
    st = state()
    check('agent auto-fixed corrupted data', rep['summary']['fixed'] >= 3 and len(st['tx']) == n - 1 and all(t['account'] in [a['id'] for a in st['accounts']] for t in st['tx']) and st['settings']['currency'] == 'Rp.', rep['fixes'])
    check('agent verified the fix', any(c['id'] == 'verify' and c['status'] == 'pass' for c in rep['checks']))
    check('undo is available after a fix', pg.locator('[data-act=undo]').is_enabled())
    pg.click('[data-act=copyReport]'); pg.wait_for_timeout(200)
    clip = pg.evaluate('navigator.clipboard.readText()')
    check('bug report copied to clipboard', clip.startswith('SUGO BUG REPORT') and 'AUTO-FIXES' in clip and 'summary:' in clip)
    pg.click('[data-act=undo]'); pg.wait_for_timeout(200)
    check('undo restores the pre-fix state', len(state()['tx']) == n and pg.locator('[data-act=undo]').is_disabled())
    pg.click('[data-act=diag]'); pg.wait_for_timeout(300)
    check('agent can fix it again after undo', len(state()['tx']) == n - 1)

    # persistence + offline-safe reload
    pg.reload(); pg.wait_for_timeout(500)
    check('data persists across reload', len(state()['tx']) == n - 1 and pg.locator('.sheet').count() == 0)

    # every route renders on a small phone too, without horizontal overflow
    pg.set_viewport_size({'width': 360, 'height': 640})
    for r in ['home', 'chart', 'cashflow', 'debts', 'savings', 'wish', 'settings']:
        route(r)
        ov = pg.evaluate("document.getElementById('view').scrollWidth > document.getElementById('view').clientWidth + 1")
        check(f'no horizontal overflow on {r} (360px)', not ov)

    check('no console errors / exceptions during the whole run', not errors, errors)
    b.close()

print(f'\n{passed} checks passed, {len(fails)} failed')
if fails: print('FAILED:', fails); sys.exit(1)
