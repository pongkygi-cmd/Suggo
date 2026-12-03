/* Sugo – data model: constants, default/demo state, repair (sanitizer) and selectors. Pure logic, no DOM. */
(function (root) {
  'use strict';
  const U = (root.Sugo && root.Sugo.util) || require('./util.js');
  const M = {};

  M.VERSION = '1.0.2';
  M.SCHEMA = 1;

  /* ---- budget plan (the 50/20/15/10/5 rule) ---- */
  M.BUCKETS = ['needs', 'saving', 'emergency', 'charity', 'fun'];
  M.PLAN = { needs: 50, saving: 20, emergency: 15, charity: 10, fun: 5 };
  M.BUCKET_COLORS = { needs: '#2f5bff', saving: '#d4f545', emergency: '#f26a3d', charity: '#94c9dc', fun: '#f1f1ec', free: '#2d3a52' };

  M.CATEGORIES = [
    { id: 'rent', bucket: 'needs', icon: 'home' },
    { id: 'food', bucket: 'needs', icon: 'basket' },
    { id: 'bills', bucket: 'needs', icon: 'bolt' },
    { id: 'transport', bucket: 'needs', icon: 'car' },
    { id: 'health', bucket: 'needs', icon: 'heart' },
    { id: 'education', bucket: 'needs', icon: 'book' },
    { id: 'bankfee', bucket: 'needs', icon: 'bank', group: 'bank' },
    { id: 'other', bucket: 'needs', icon: 'tag' },
    { id: 'coffee', bucket: 'fun', icon: 'cup' },
    { id: 'shopping', bucket: 'fun', icon: 'bag' },
    { id: 'entertainment', bucket: 'fun', icon: 'film' },
    { id: 'charity', bucket: 'charity', icon: 'gift' },
  ];
  M.INCOME_CATS = ['salary', 'freelance', 'bonus', 'gift', 'interest', 'other'];
  M.INCOME_GROUP = { interest: 'bank' };
  M.CATEGORY_GROUPS = ['bank', 'ewallet', 'cash'];
  M.CUSTOM_BUCKETS = ['needs', 'fun', 'charity'];
  M.ACCOUNT_TYPES = ['bank', 'ewallet', 'cash'];
  M.DEBT_TYPES = ['hutang', 'paylater', 'kpr', 'credit', 'other'];
  M.BUILTIN_METHODS = ['cash', 'debit', 'qr', 'transfer'];
  M.LANGS = ['en', 'id'];

  M.catById = (id) => M.CATEGORIES.find((c) => c.id === id);
  /** Budget bucket of an expense category (built-in or user-created). Pass the state to resolve custom categories. */
  M.catBucket = (id, s) => {
    const b = M.catById(id);
    if (b) return b.bucket;
    const c = s && s.categories && s.categories.find((x) => x.id === id);
    return c && c.bucket ? c.bucket : 'needs';
  };
  M.customCat = (s, id) => s.categories.find((c) => c.id === id);

  /* ---- default state ---- */
  M.defaultState = () => ({
    v: M.SCHEMA,
    settings: { lang: 'en', currency: 'Rp.', dailyLimit: 200000, salary: 0, payday: 25, salaryAuto: false, salaryAccount: '', salaryLast: '', onboarded: false, hideBalance: false, expenseCollapsed: false },
    accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash', opening: 0 }],
    methods: M.BUILTIN_METHODS.map((id) => ({ id, name: id, builtin: true })),
    categories: [],
    tx: [],
    pots: [{ id: 'pot_main', name: 'Main', }],
    savingEntries: [],
    wishes: [],
    debts: [],
  });

  /* ---- repair: validate + sanitize any state; returns {state, applied:[{code,count}]} ---- */
  M.repair = function repair(raw) {
    const c = {};
    const bad = (code, n) => { c[code] = (c[code] || 0) + (n || 1); };
    const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' ? U.parseAmount(v) : NaN);
    const now = Date.now();
    const out = M.defaultState();

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { state: out, applied: [{ code: 'state_reset', count: 1 }] };
    }
    const arr = (v, code) => { if (Array.isArray(v)) return v; if (v !== undefined) bad(code); return []; };
    const uniq = (set, o, prefix) => {
      if (typeof o.id !== 'string' || !o.id || set.has(o.id)) { o.id = U.uid(prefix); bad('dup_id'); }
      set.add(o.id);
    };

    // settings
    const st = raw.settings && typeof raw.settings === 'object' ? raw.settings : (bad('settings'), {});
    out.settings.lang = M.LANGS.includes(st.lang) ? st.lang : (st.lang !== undefined && bad('settings'), 'en');
    const cur = typeof st.currency === 'string' ? st.currency.trim().slice(0, 8) : '';
    out.settings.currency = cur || (st.currency !== undefined && bad('settings'), 'Rp.');
    const dl = num(st.dailyLimit);
    out.settings.dailyLimit = dl >= 0 ? dl : (st.dailyLimit !== undefined && bad('settings'), 200000);
    const sal = num(st.salary);
    out.settings.salary = sal >= 0 ? sal : (st.salary !== undefined && bad('settings'), 0);
    out.settings.onboarded = !!st.onboarded;
    const pd = Math.round(num(st.payday));
    out.settings.payday = pd >= 1 && pd <= 31 ? pd : (st.payday !== undefined && bad('settings'), 25);
    out.settings.salaryAuto = !!st.salaryAuto;
    out.settings.salaryLast = typeof st.salaryLast === 'string' && /^\d{4}-\d{2}$/.test(st.salaryLast) ? st.salaryLast : (st.salaryLast ? (bad('settings'), '') : '');
    out.settings.hideBalance = !!st.hideBalance;
    out.settings.expenseCollapsed = !!st.expenseCollapsed;

    // accounts
    const accSet = new Set();
    out.accounts = [];
    arr(raw.accounts, 'accounts').forEach((a) => {
      if (!a || typeof a !== 'object') return bad('accounts');
      const name = String(a.name == null ? '' : a.name).trim().slice(0, 30);
      const type = M.ACCOUNT_TYPES.includes(a.type) ? a.type : (bad('accounts'), 'bank');
      let opening = num(a.opening);
      if (!Number.isFinite(opening)) { if (a.opening !== undefined) bad('accounts'); opening = 0; }
      const acc = { id: a.id, name: name || (bad('accounts'), 'Account'), type, opening: U.round2(opening) };
      uniq(accSet, acc, 'acc');
      out.accounts.push(acc);
    });
    if (!out.accounts.length) { out.accounts.push({ id: 'acc_cash', name: 'Cash', type: 'cash', opening: 0 }); accSet.add('acc_cash'); }
    const firstAcc = out.accounts[0].id;
    out.settings.salaryAccount = accSet.has(st.salaryAccount) ? st.salaryAccount : (st.salaryAccount ? (bad('settings'), '') : '');

    // user-created categories
    const catSet = new Set(M.CATEGORIES.map((k) => k.id).concat(M.INCOME_CATS));
    out.categories = [];
    arr(raw.categories, 'categories').forEach((c) => {
      if (!c || typeof c !== 'object') return bad('categories');
      const name = String(c.name == null ? '' : c.name).trim().slice(0, 24);
      if (!name) return bad('categories');
      const kind = c.kind === 'income' ? 'income' : 'expense';
      const cat = { id: c.id, name, kind, bucket: kind === 'expense' ? (M.CUSTOM_BUCKETS.includes(c.bucket) ? c.bucket : (bad('categories'), 'needs')) : '', group: M.CATEGORY_GROUPS.includes(c.group) ? c.group : '' };
      uniq(catSet, cat, 'c');
      out.categories.push(cat);
    });
    const validCat = (kind, id) => (kind === 'expense' ? !!M.catById(id) : M.INCOME_CATS.includes(id)) || out.categories.some((c) => c.id === id && c.kind === kind);

    // payment methods (built-ins always present, custom ones kept)
    const methodSet = new Set(M.BUILTIN_METHODS);
    out.methods = M.BUILTIN_METHODS.map((id) => ({ id, name: id, builtin: true }));
    arr(raw.methods, 'methods').forEach((m) => {
      if (!m || typeof m !== 'object' || m.builtin || M.BUILTIN_METHODS.includes(m.id)) return;
      const name = String(m.name || '').trim().slice(0, 24);
      if (!name) return bad('methods');
      const mm = { id: m.id, name, builtin: false };
      uniq(methodSet, mm, 'm');
      out.methods.push(mm);
    });

    // transactions
    const txSet = new Set();
    const autoSeen = new Set();
    out.tx = [];
    arr(raw.tx, 'tx').forEach((x) => {
      if (!x || typeof x !== 'object') return bad('tx_removed');
      if (!['expense', 'income', 'transfer'].includes(x.kind)) return bad('tx_removed');
      const amount = num(x.amount);
      if (!(amount > 0)) return bad('tx_removed');
      let ts = num(x.ts);
      if (!(ts > 0)) { ts = now; bad('tx_field'); }
      const t = { id: x.id, kind: x.kind, amount: U.round2(amount), ts, note: String(x.note == null ? '' : x.note).slice(0, 80) };
      if (x.kind === 'transfer') {
        if (!accSet.has(x.account) || !accSet.has(x.to) || x.account === x.to) return bad('tx_removed');
        t.account = x.account; t.to = x.to;
      } else {
        t.account = accSet.has(x.account) ? x.account : (bad('tx_ref'), firstAcc);
        t.cat = validCat(x.kind, x.cat) ? x.cat : (bad('tx_field'), 'other');
        t.method = methodSet.has(x.method) ? x.method : (bad('tx_ref'), 'cash');
      }
      if (typeof x.auto === 'string' && x.auto) {
        if (autoSeen.has(x.auto)) return bad('tx_removed');   // duplicate auto-salary entry
        autoSeen.add(x.auto); t.auto = x.auto.slice(0, 24);
      }
      uniq(txSet, t, 'tx');
      out.tx.push(t);
    });

    // savings pots + entries
    const potSet = new Set();
    out.pots = [];
    arr(raw.pots, 'pots').forEach((p) => {
      if (!p || typeof p !== 'object') return bad('pots');
      const pot = { id: p.id, name: String(p.name || '').trim().slice(0, 30) || (bad('pots'), 'Pot') };
      uniq(potSet, pot, 'pot');
      out.pots.push(pot);
    });
    if (!out.pots.length) { out.pots.push({ id: 'pot_main', name: 'Main' }); potSet.add('pot_main'); }
    const entrySet = new Set();
    out.savingEntries = [];
    arr(raw.savingEntries, 'savings').forEach((e) => {
      if (!e || typeof e !== 'object') return bad('savings_removed');
      const amount = num(e.amount);
      if (!Number.isFinite(amount) || amount === 0) return bad('savings_removed');
      let ts = num(e.ts);
      if (!(ts > 0)) { ts = now; bad('savings_fixed'); }
      const ent = {
        id: e.id,
        pot: potSet.has(e.pot) ? e.pot : (bad('savings_fixed'), out.pots[0].id),
        amount: U.round2(amount),
        bucket: e.bucket === 'emergency' ? 'emergency' : 'saving',
        account: e.account && accSet.has(e.account) ? e.account : (e.account ? (bad('savings_fixed'), null) : null),
        note: String(e.note == null ? '' : e.note).slice(0, 80),
        ts,
      };
      uniq(entrySet, ent, 'sv');
      out.savingEntries.push(ent);
    });

    // payments helper (wish contributions and debt payments)
    const cleanPayments = (list, code) => {
      const set = new Set();
      const res = [];
      arr(list, code).forEach((p) => {
        if (!p || typeof p !== 'object') return bad(code);
        const amount = num(p.amount);
        if (!(amount > 0)) return bad(code);
        let ts = num(p.ts);
        if (!(ts > 0)) { ts = now; bad(code); }
        const pay = { id: p.id, amount: U.round2(amount), ts, account: p.account && accSet.has(p.account) ? p.account : (p.account ? (bad(code), null) : null) };
        uniq(set, pay, 'pay');
        res.push(pay);
      });
      return res;
    };

    // wishes
    const wishSet = new Set();
    out.wishes = [];
    arr(raw.wishes, 'wishes').forEach((w) => {
      if (!w || typeof w !== 'object') return bad('wishes');
      let target = num(w.target);
      if (!(target >= 0)) { target = 0; bad('wishes'); }
      let image = '';
      if (typeof w.image === 'string' && w.image) {
        if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(w.image) && w.image.length < 1500000) image = w.image;
        else bad('wishes');
      }
      const wish = { id: w.id, name: String(w.name || '').trim().slice(0, 40) || (bad('wishes'), 'Wish'), target: U.round2(target), note: String(w.note || '').slice(0, 60), image, contribs: cleanPayments(w.contribs, 'wishes') };
      uniq(wishSet, wish, 'wish');
      out.wishes.push(wish);
    });

    // debts
    const debtSet = new Set();
    out.debts = [];
    arr(raw.debts, 'debts').forEach((d) => {
      if (!d || typeof d !== 'object') return bad('debts_removed');
      const amount = num(d.amount);
      if (!(amount > 0)) return bad('debts_removed');
      const debt = {
        id: d.id,
        name: String(d.name || '').trim().slice(0, 40) || (bad('debts'), 'Debt'),
        type: M.DEBT_TYPES.includes(d.type) ? d.type : (bad('debts'), 'other'),
        dir: d.dir === 'owed' ? 'owed' : 'owe',
        amount: U.round2(amount),
        due: U.isDayKey(d.due) ? d.due : (d.due ? (bad('debts'), '') : ''),
        note: String(d.note || '').slice(0, 80),
        created: num(d.created) > 0 ? num(d.created) : now,
        payments: cleanPayments(d.payments, 'debts'),
      };
      uniq(debtSet, debt, 'debt');
      out.debts.push(debt);
    });

    const applied = Object.keys(c).map((code) => ({ code, count: c[code] }));
    return { state: out, applied };
  };

  /* ---- selectors ---- */
  M.accountBalance = (s, id) => {
    const a = s.accounts.find((x) => x.id === id);
    if (!a) return 0;
    let b = a.opening;
    s.tx.forEach((t) => {
      if (t.kind === 'income' && t.account === id) b += t.amount;
      else if (t.kind === 'expense' && t.account === id) b -= t.amount;
      else if (t.kind === 'transfer') { if (t.account === id) b -= t.amount; if (t.to === id) b += t.amount; }
    });
    s.savingEntries.forEach((e) => { if (e.account === id) b -= e.amount; });
    s.wishes.forEach((w) => w.contribs.forEach((p) => { if (p.account === id) b -= p.amount; }));
    s.debts.forEach((d) => d.payments.forEach((p) => { if (p.account === id) b += d.dir === 'owed' ? p.amount : -p.amount; }));
    return U.round2(b);
  };
  M.totalBalance = (s) => U.round2(U.sum(s.accounts, (a) => M.accountBalance(s, a.id)));
  M.txOfDay = (s, key) => s.tx.filter((t) => U.dayKey(t.ts) === key).sort((a, b) => a.ts - b.ts);
  M.txOfMonth = (s, mk) => s.tx.filter((t) => U.monthKey(t.ts) === mk);
  M.dayTotals = (s, key) => {
    const list = M.txOfDay(s, key);
    return {
      income: U.sum(list.filter((t) => t.kind === 'income'), (t) => t.amount),
      expense: U.sum(list.filter((t) => t.kind === 'expense'), (t) => t.amount),
    };
  };
  M.potBalance = (s, id) => U.round2(U.sum(s.savingEntries.filter((e) => e.pot === id), (e) => e.amount));
  M.totalSavings = (s) => U.round2(U.sum(s.savingEntries, (e) => e.amount));
  M.wishSaved = (w) => U.round2(U.sum(w.contribs, (p) => p.amount));
  M.wishPct = (w) => (w.target > 0 ? Math.min(100, Math.round((M.wishSaved(w) / w.target) * 100)) : 0);
  M.debtPaid = (d) => U.round2(U.sum(d.payments, (p) => p.amount));
  M.debtRemaining = (d) => Math.max(0, U.round2(d.amount - M.debtPaid(d)));
  M.isOverdue = (d, todayKey) => !!d.due && M.debtRemaining(d) > 0 && d.due < todayKey;
  M.daysInMonth = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); };

  /* ---- automatic salary on payday ---- */
  M.salaryDueDate = (mk, day) => mk + '-' + U.pad(Math.min(Math.max(1, day), M.daysInMonth(mk)));
  /** Salary entries that are due now (never duplicates; catches up missed paydays, max 12 months). */
  M.dueSalaries = (s, now) => {
    const st = s.settings;
    const out = { tx: [], last: st.salaryLast };
    if (!st.salaryAuto || !(st.salary > 0) || !(st.payday >= 1 && st.payday <= 31)) return out;
    const today = U.dayKey(now);
    const cur = today.slice(0, 7);
    const acc = s.accounts.some((a) => a.id === st.salaryAccount) ? st.salaryAccount : s.accounts[0].id;
    let mk = st.salaryLast ? U.addMonths(st.salaryLast, 1) : cur;
    const earliest = U.addMonths(cur, -11);
    if (mk < earliest) mk = earliest;
    for (; mk <= cur; mk = U.addMonths(mk, 1)) {
      const due = M.salaryDueDate(mk, st.payday);
      if (due > today) break;
      out.last = mk;
      const key = 'salary-' + mk;
      if (s.tx.some((t) => t.auto === key)) continue;
      out.tx.push({ id: U.uid('tx'), kind: 'income', amount: st.salary, cat: 'salary', note: '', method: 'transfer', account: acc, ts: Math.min(U.tsFrom(due, '08:00'), now), auto: key });
    }
    return out;
  };

  /** Everything the analyst and charts need for one month. */
  M.monthSummary = (s, mk) => {
    const tx = M.txOfMonth(s, mk);
    const inMonth = (ts) => U.monthKey(ts) === mk;
    const byCat = {}; const incomeByCat = {};
    const b = { needs: 0, saving: 0, emergency: 0, charity: 0, fun: 0 };
    let income = 0; let expense = 0;
    const perDay = {};
    tx.forEach((t) => {
      if (t.kind === 'income') { income += t.amount; incomeByCat[t.cat] = (incomeByCat[t.cat] || 0) + t.amount; }
      else if (t.kind === 'expense') {
        expense += t.amount; byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
        b[M.catBucket(t.cat, s)] += t.amount;
        const k = U.dayKey(t.ts); perDay[k] = (perDay[k] || 0) + t.amount;
      }
    });
    let debtPaid = 0;
    s.debts.forEach((d) => { if (d.dir === 'owe') d.payments.forEach((p) => { if (inMonth(p.ts)) debtPaid += p.amount; }); });
    if (debtPaid) byCat.debt = debtPaid;
    b.needs += debtPaid;
    let sv = 0; let em = 0;
    s.savingEntries.forEach((e) => { if (inMonth(e.ts)) { if (e.bucket === 'emergency') em += e.amount; else sv += e.amount; } });
    s.wishes.forEach((w) => w.contribs.forEach((p) => { if (inMonth(p.ts)) sv += p.amount; }));
    b.saving = Math.max(0, sv); b.emergency = Math.max(0, em);
    const spent = b.needs + b.fun + b.charity;
    const limit = s.settings.dailyLimit;
    const daysOver = limit > 0 ? Object.values(perDay).filter((v) => v > limit).length : 0;
    return { mk, income: U.round2(income), spent: U.round2(spent), buckets: b, byCat, incomeByCat, debtPaid, daysOver, txCount: tx.length };
  };

  /* ---- demo data (relative to "now") ---- */
  M.demoState = (now) => {
    now = now || Date.now();
    let seed = 20261202;
    const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const between = (a, b) => Math.round((a + rnd() * (b - a)) / 1000) * 1000;
    const s = M.defaultState();
    s.settings.onboarded = true; s.settings.salary = 8000000; s.settings.dailyLimit = 200000;
    s.settings.payday = 1; s.settings.salaryAuto = true; s.settings.salaryAccount = 'acc_bca'; s.settings.salaryLast = U.monthKey(now);
    s.categories = [{ id: 'c_gopayfee', name: 'Gopay top-up fee', kind: 'expense', bucket: 'needs', group: 'ewallet' }];
    s.accounts = [
      { id: 'acc_bca', name: 'BCA', type: 'bank', opening: 4200000 },
      { id: 'acc_sea', name: 'SEA Bank', type: 'bank', opening: 1800000 },
      { id: 'acc_mandiri', name: 'Mandiri', type: 'bank', opening: 900000 },
      { id: 'acc_gopay', name: 'Gopay', type: 'ewallet', opening: 1200000 },
      { id: 'acc_dana', name: 'Dana', type: 'ewallet', opening: 2500000 },
      { id: 'acc_cash', name: 'Cash', type: 'cash', opening: 1200000 },
    ];
    s.methods.push({ id: 'm_shopeepay', name: 'ShopeePay', builtin: false });
    s.pots = [{ id: 'pot_sea', name: 'SEA Bank' }, { id: 'pot_cash', name: 'Cash' }];
    const add = (kind, amount, cat, note, method, account, ts) => {
      if (ts > now) return;
      s.tx.push({ id: U.uid('tx'), kind, amount, cat, note, method, account, ts });
    };
    const at = (daysAgo, h, m) => { const d = new Date(now); d.setDate(d.getDate() - daysAgo); d.setHours(h, m, 0, 0); return d.getTime(); };
    for (let i = 44; i >= 0; i--) {
      const dow = new Date(at(i, 12, 0)).getDay();
      add('expense', between(12000, 35000), 'coffee', 'Coffee', 'qr', 'acc_gopay', at(i, 7, 30));
      add('expense', between(25000, 60000), 'food', 'Lunch', rnd() > 0.5 ? 'debit' : 'qr', rnd() > 0.5 ? 'acc_bca' : 'acc_dana', at(i, 12, 15));
      add('expense', between(10000, 40000), 'transport', 'Gas / parking', 'cash', 'acc_cash', at(i, 8, 0));
      if (rnd() > 0.55) add('expense', between(30000, 90000), 'food', 'Dinner', 'qr', 'acc_dana', at(i, 18, 40));
      if ((dow === 0 || dow === 6) && rnd() > 0.45) add('expense', between(80000, 250000), rnd() > 0.5 ? 'entertainment' : 'shopping', rnd() > 0.5 ? 'Movie night' : 'Shopping', 'debit', 'acc_bca', at(i, 16, 20));
    }
    for (let off = -1; off <= 0; off++) {
      const dt = (day, h) => new Date(new Date(now).getFullYear(), new Date(now).getMonth() + off, day, h, 0, 0).getTime();
      add('income', 8000000, 'salary', 'Salary', 'transfer', 'acc_bca', dt(1, 9));
      add('expense', 1500000, 'rent', 'Rent', 'transfer', 'acc_bca', dt(1, 10));
      add('expense', 450000, 'bills', 'Electric & internet', 'transfer', 'acc_bca', dt(1, 11));
      add('expense', 150000, 'charity', 'Donation', 'transfer', 'acc_mandiri', dt(1, 12));
      const sv = (pot, amount, bucket, note, day) => { const ts = dt(day, 10); if (ts <= now) s.savingEntries.push({ id: U.uid('sv'), pot, amount, bucket, account: 'acc_bca', note, ts }); };
      sv('pot_sea', 1200000, 'saving', 'Monthly saving', 4);
      sv('pot_sea', 600000, 'emergency', 'Emergency fund', 4);
    }
    s.tx.filter((x) => x.cat === 'salary').forEach((x) => { x.auto = 'salary-' + U.monthKey(x.ts); });
    s.savingEntries.push({ id: U.uid('sv'), pot: 'pot_cash', amount: 250000, bucket: 'saving', account: null, note: 'Cash jar', ts: at(20, 9, 0) });
    s.wishes = [
      { id: U.uid('wish'), name: 'Cineli bike', target: 5000000, note: 'ShopeePay', image: '', contribs: [{ id: U.uid('pay'), amount: 1500000, ts: at(30, 9, 0), account: null }, { id: U.uid('pay'), amount: 500000, ts: at(10, 9, 0), account: null }] },
      { id: U.uid('wish'), name: 'Noise-cancelling headphones', target: 3500000, note: '', image: '', contribs: [{ id: U.uid('pay'), amount: 2100000, ts: at(25, 9, 0), account: null }] },
    ];
    const dayKeyOff = (n) => U.addDays(U.dayKey(now), n);
    s.debts = [
      { id: U.uid('debt'), name: 'Shopee PayLater', type: 'paylater', dir: 'owe', amount: 350000, due: dayKeyOff(10), note: '', created: now, payments: [] },
      { id: U.uid('debt'), name: 'KPR Bank BTN', type: 'kpr', dir: 'owe', amount: 85000000, due: dayKeyOff(18), note: 'Installment 2.5M / month', created: now, payments: [{ id: U.uid('pay'), amount: 2500000, ts: at(32, 9, 0), account: 'acc_bca' }, { id: U.uid('pay'), amount: 2500000, ts: at(2, 9, 0), account: 'acc_bca' }] },
      { id: U.uid('debt'), name: 'Credit card BCA', type: 'credit', dir: 'owe', amount: 1250000, due: dayKeyOff(-3), note: '', created: now, payments: [] },
      { id: U.uid('debt'), name: 'Hutang Budi', type: 'hutang', dir: 'owe', amount: 500000, due: dayKeyOff(5), note: '', created: now, payments: [] },
      { id: U.uid('debt'), name: 'Andi (request)', type: 'hutang', dir: 'owed', amount: 200000, due: dayKeyOff(7), note: '', created: now, payments: [] },
    ];
    return M.repair(s).state;
  };

  root.Sugo = root.Sugo || {};
  root.Sugo.model = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
