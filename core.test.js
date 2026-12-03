'use strict';
// Run with: node core.test.js   (Node 18+, no dependencies)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const U = require('./util.js');
const I = require('./i18n.js');
const M = require('./model.js');
const A = require('./analyst.js');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { console.error('FAIL  ' + name + '\n' + (e.stack || e)); process.exitCode = 1; } };

test('parseAmount understands Indonesian and English formats', () => {
  const c = [['1.500.000', 1500000], ['1,500,000', 1500000], ['12,5', 12.5], ['12.5', 12.5], ['Rp 20.000', 20000], ['75000', 75000], ['0', 0]];
  c.forEach(([i, o]) => assert.equal(U.parseAmount(i), o, i));
  ['', 'abc', null, undefined].forEach((i) => assert.ok(Number.isNaN(U.parseAmount(i))));
});

test('date helpers', () => {
  assert.equal(U.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(U.addMonths('2026-12', 1), '2027-01');
  assert.equal(U.addMonths('2026-01', -1), '2025-12');
  assert.ok(U.isDayKey('2026-02-28')); assert.ok(!U.isDayKey('2026-13-40')); assert.ok(!U.isDayKey('x'));
});

test('plan is 50/20/15/10/5 and sums to 100', () => {
  assert.deepEqual(M.PLAN, { needs: 50, saving: 20, emergency: 15, charity: 10, fun: 5 });
  assert.equal(U.sum(M.BUCKETS, (k) => M.PLAN[k]), 100);
});

test('default and demo states survive repair unchanged (no false fixes)', () => {
  assert.deepEqual(M.repair(M.defaultState()).applied, []);
  const demo = M.demoState(new Date('2026-12-02T14:00:00+07:00').getTime());
  assert.deepEqual(M.repair(demo).applied, []);
  assert.ok(demo.accounts.every((a) => M.accountBalance(demo, a.id) > 0), 'demo accounts stay positive');
  assert.ok(demo.tx.length > 50 && demo.debts.length === 5 && demo.accounts.length === 6);
});

test('repair fixes corrupt data and reports it', () => {
  const s = M.defaultState();
  s.settings.lang = 'xx'; s.settings.currency = ''; s.settings.dailyLimit = -5;
  s.tx = [
    { id: 'a', kind: 'expense', amount: 'abc', ts: 1, account: 'acc_cash', cat: 'food', method: 'cash' },       // removed
    { id: 'b', kind: 'expense', amount: 5000, ts: 'x', account: 'ghost', cat: 'nope', method: 'zzz' },         // fixed
    { id: 'b', kind: 'income', amount: 100, ts: Date.now(), account: 'acc_cash', cat: 'salary', method: 'cash' }, // duplicate id
    { id: 'c', kind: 'transfer', amount: 10, ts: Date.now(), account: 'acc_cash', to: 'acc_cash' },             // removed
    null, 5,
  ];
  s.debts = [{ id: 'd', name: '', type: 'weird', amount: 100, due: 'bad', payments: [{ amount: -1 }, { amount: 50, ts: 5, account: 'ghost' }] }];
  s.wishes = [{ id: 'w', name: 'x', target: -3, image: 'javascript:alert(1)', contribs: 'no' }];
  const r = M.repair(s);
  const codes = r.applied.map((a) => a.code);
  ['settings', 'tx_removed', 'tx_field', 'tx_ref', 'dup_id', 'debts', 'wishes'].forEach((c) => assert.ok(codes.includes(c), c + ' in ' + codes));
  assert.equal(r.state.tx.length, 2);
  assert.ok(r.state.tx.every((t) => r.state.accounts.some((a) => a.id === t.account)));
  assert.equal(new Set(r.state.tx.map((t) => t.id)).size, 2);
  assert.equal(r.state.settings.lang, 'en'); assert.equal(r.state.settings.currency, 'Rp.'); assert.equal(r.state.settings.dailyLimit, 200000);
  assert.equal(r.state.wishes[0].image, ''); assert.equal(r.state.debts[0].type, 'other'); assert.equal(r.state.debts[0].due, '');
  assert.deepEqual(M.repair(r.state).applied, [], 'second pass is clean');
  assert.equal(M.repair(null).state.accounts.length, 1);
  assert.equal(M.repair('garbage').applied[0].code, 'state_reset');
});

test('account balances: income, expense, transfer, savings, wish and debt payments', () => {
  const s = M.defaultState();
  s.accounts = [{ id: 'a', name: 'A', type: 'bank', opening: 1000 }, { id: 'b', name: 'B', type: 'cash', opening: 0 }];
  const now = Date.now();
  s.tx = [
    { id: '1', kind: 'income', amount: 500, ts: now, account: 'a', cat: 'salary', method: 'transfer' },
    { id: '2', kind: 'expense', amount: 200, ts: now, account: 'a', cat: 'food', method: 'qr' },
    { id: '3', kind: 'transfer', amount: 300, ts: now, account: 'a', to: 'b' },
  ];
  s.savingEntries = [{ id: 's', pot: 'pot_main', amount: 100, bucket: 'saving', account: 'a', ts: now }];
  s.wishes = [{ id: 'w', name: 'x', target: 1000, contribs: [{ id: 'p', amount: 50, account: 'a', ts: now }] }];
  s.debts = [{ id: 'd', name: 'x', type: 'kpr', dir: 'owe', amount: 400, payments: [{ id: 'p', amount: 40, account: 'a', ts: now }] },
    { id: 'e', name: 'y', type: 'hutang', dir: 'owed', amount: 400, payments: [{ id: 'p', amount: 25, account: 'a', ts: now }] }];
  const r = M.repair(s).state;
  assert.equal(M.accountBalance(r, 'a'), 1000 + 500 - 200 - 300 - 100 - 50 - 40 + 25);
  assert.equal(M.accountBalance(r, 'b'), 300);
  assert.equal(M.totalBalance(r), M.accountBalance(r, 'a') + 300);
  assert.equal(M.debtRemaining(r.debts[0]), 360);
  assert.equal(M.wishPct(r.wishes[0]), 5);
});

function monthState(spend) {
  const s = M.defaultState();
  const ts = new Date('2026-11-10T10:00:00').getTime();
  s.settings.salary = 10000000; s.settings.dailyLimit = 0; // 0 = no daily limit
  s.tx = [{ id: 'i', kind: 'income', amount: 10000000, ts, account: 'acc_cash', cat: 'salary', method: 'cash' }];
  const add = (cat, amount) => s.tx.push({ id: 'e' + s.tx.length, kind: 'expense', amount, ts, account: 'acc_cash', cat, method: 'cash' });
  spend.needs && add('rent', spend.needs); spend.fun && add('shopping', spend.fun); spend.charity && add('charity', spend.charity);
  spend.saving && s.savingEntries.push({ id: 'sv', pot: 'pot_main', amount: spend.saving, bucket: 'saving', account: null, ts });
  spend.emergency && s.savingEntries.push({ id: 'em', pot: 'pot_main', amount: spend.emergency, bucket: 'emergency', account: null, ts });
  return M.repair(s).state;
}
const NOW = new Date('2026-12-02T12:00:00').getTime(); // November is a finished month

test('analyst: following the plan perfectly is healthy (score 100)', () => {
  const r = A.analyze(monthState({ needs: 5000000, saving: 2000000, emergency: 1500000, charity: 1000000, fun: 500000 }), '2026-11', NOW);
  assert.equal(r.score, 100); assert.equal(r.level, 'healthy');
  assert.ok(Math.abs(r.free) < 1);
  assert.ok(r.findings.every((f) => f.sev === 'good'));
});

test('analyst: overspending and no saving is unhealthy with suggestions', () => {
  const r = A.analyze(monthState({ needs: 7500000, fun: 3000000 }), '2026-11', NOW);
  assert.equal(r.level, 'unhealthy'); assert.ok(r.score < 50);
  const ids = A.suggestions(r).map((f) => f.id);
  ['needs', 'saving', 'emergency', 'fun', 'flow'].forEach((x) => assert.ok(ids.includes(x), x));
  assert.equal(r.buckets.needs.actualPct, 75);
});

test('analyst: middle case is caution; early-month savings are forgiven', () => {
  const mid = A.analyze(monthState({ needs: 5500000, saving: 1000000, emergency: 700000, charity: 500000, fun: 800000 }), '2026-11', NOW);
  assert.equal(mid.level, 'caution');
  const s = monthState({ needs: 1000000 });
  const early = A.analyze(s, '2026-11', new Date('2026-11-02T12:00:00').getTime());
  assert.equal(early.level, 'healthy', 'day 2 of month, nothing saved yet should not be punished');
});

test('analyst: no salary / no data are handled', () => {
  const s = M.defaultState();
  assert.equal(A.analyze(s, '2026-11', NOW).level, 'unknown');
  assert.equal(A.analyze(s, '2026-11', NOW).findings[0].id, 'noBase');
  s.settings.salary = 5000000;
  const r = A.analyze(s, '2026-11', NOW);
  assert.equal(r.level, 'unknown'); assert.equal(r.score, null);
});

test('analyst: uses recorded income when salary is not set, pie slices add up', () => {
  const s = monthState({ needs: 2000000 }); s.settings.salary = 0;
  const r = A.analyze(s, '2026-11', NOW);
  assert.equal(r.baseSource, 'income'); assert.equal(r.base, 10000000);
  const total = U.sum(M.BUCKETS, (k) => r.buckets[k].actual) + r.free;
  assert.equal(Math.round(total), 10000000);
});

test('i18n: both languages have identical keys and no empty strings', () => {
  const en = Object.keys(I.dict.en), id = Object.keys(I.dict.id);
  assert.deepEqual(en.filter((k) => !(k in I.dict.id)), []);
  assert.deepEqual(id.filter((k) => !(k in I.dict.en)), []);
  en.forEach((k) => { assert.ok(I.dict.en[k] && I.dict.id[k], k); });
  // placeholders must match between languages
  en.forEach((k) => {
    const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.equal(ph(I.dict.en[k]), ph(I.dict.id[k]), 'placeholders differ: ' + k);
  });
});

test('i18n: every translation key used in the source exists', () => {
  const dir = __dirname;
  const src = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !/\.test\.js$|^serve\.js$|^sw\.js$|^build/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const used = new Set();
  for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_]+)'/g)) if (!m[1].endsWith('_')) used.add(m[1]);
  // dynamic families
  M.BUCKETS.forEach((k) => used.add('b_' + k));
  M.CATEGORIES.forEach((c) => used.add('cat_' + c.id)); used.add('cat_debt');
  M.INCOME_CATS.forEach((c) => used.add('inc_' + c));
  M.ACCOUNT_TYPES.forEach((c) => used.add('acc_' + c));
  M.DEBT_TYPES.forEach((c) => used.add('debt_' + c));
  M.BUILTIN_METHODS.forEach((c) => used.add('m_' + c));
  ['healthy', 'caution', 'unhealthy', 'unknown'].forEach((l) => { used.add('v_' + l); used.add('vd_' + l); });
  ['plan', 'expenses', 'income'].forEach((k) => used.add('tab_' + k));
  require('./analyst.js');
  ['noBase', 'needs', 'saving', 'emergency', 'charity', 'fun', 'flow', 'dailyOver', 'debtLoad', 'overdue'].forEach((x) => { used.add('f_' + x); used.add('s_' + x); });
  for (const m of fs.readFileSync(path.join(dir, 'model.js'), 'utf8').matchAll(/bad\('([a-z_]+)'/g)) used.add('fix_' + m[1]);
  used.add('fix_state_reset');
  const missing = [...used].filter((k) => !(k in I.dict.en));
  assert.deepEqual(missing, []);
});

test('every finding id emitted by the analyst has a message', () => {
  const src = fs.readFileSync(path.join(__dirname, 'analyst.js'), 'utf8');
  const ids = new Set([...src.matchAll(/add\('([A-Za-z]+)'/g)].map((m) => m[1]));
  ['saving', 'emergency', 'charity'].forEach((k) => ids.add(k));
  ids.forEach((x) => { assert.ok('f_' + x in I.dict.en, 'f_' + x); assert.ok('s_' + x in I.dict.en, 's_' + x); });
});

test('monthSummary counts debt payments as needs and wish money as saving', () => {
  const s = M.defaultState();
  const ts = new Date('2026-11-05T10:00:00').getTime();
  s.debts = [{ id: 'd', name: 'KPR', type: 'kpr', dir: 'owe', amount: 1000, payments: [{ id: 'p', amount: 100, ts, account: null }] }];
  s.wishes = [{ id: 'w', name: 'Bike', target: 500, contribs: [{ id: 'p', amount: 60, ts, account: null }] }];
  const m = M.monthSummary(M.repair(s).state, '2026-11');
  assert.equal(m.buckets.needs, 100); assert.equal(m.buckets.saving, 60); assert.equal(m.byCat.debt, 100);
});

test('packaging: every file referenced by index.html, sw.js and the manifest exists next to index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((r) => !/^https?:/.test(r));
  const sw = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
  const assets = [...(sw.match(/ASSETS = \[([\s\S]*?)\]/)[1]).matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((a) => a !== './');
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.webmanifest'), 'utf8'));
  const all = new Set(refs.concat(assets, man.icons.map((i) => i.src)));
  assert.ok(all.size >= 15, 'found ' + all.size);
  const missing = [...all].filter((f) => !fs.existsSync(path.join(__dirname, f)));
  assert.deepEqual(missing, []);
  // flat layout: no sub-folder references at all
  assert.deepEqual([...all].filter((f) => f.includes('/')), []);
  // every script in index.html is cached by the service worker
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts.filter((x) => !assets.includes(x)), []);
});

test('automatic salary: credited on payday, catches up, never duplicates', () => {
  const s = M.defaultState();
  Object.assign(s.settings, { salary: 8000000, payday: 25, salaryAuto: true, salaryLast: '2026-10' });
  const dec2 = new Date('2026-12-02T10:00:00').getTime();
  const r = M.dueSalaries(s, dec2);
  assert.equal(r.tx.length, 1, 'November 25 is due, December 25 is not');
  assert.equal(U.dayKey(r.tx[0].ts), '2026-11-25'); assert.equal(r.tx[0].auto, 'salary-2026-11'); assert.equal(r.tx[0].amount, 8000000);
  assert.equal(r.last, '2026-11');
  r.tx.forEach((x) => s.tx.push(x)); s.settings.salaryLast = r.last;
  assert.equal(M.dueSalaries(s, dec2).tx.length, 0, 'idempotent');
  const dec25 = M.dueSalaries(s, new Date('2026-12-25T07:00:00').getTime());
  assert.equal(dec25.tx.length, 1); assert.ok(dec25.tx[0].ts <= new Date('2026-12-25T07:00:00').getTime());
  // manual mode / zero salary never add anything
  s.settings.salaryAuto = false; assert.equal(M.dueSalaries(s, dec2).tx.length, 0);
  s.settings.salaryAuto = true; s.settings.salary = 0; assert.equal(M.dueSalaries(s, dec2).tx.length, 0);
});

test('automatic salary: day 31 falls on the last day of short months; catch-up capped at 12 months; manual entry blocks the auto one', () => {
  assert.equal(M.salaryDueDate('2027-02', 31), '2027-02-28'); assert.equal(M.salaryDueDate('2028-02', 31), '2028-02-29'); assert.equal(M.salaryDueDate('2026-04', 31), '2026-04-30');
  const s = M.defaultState();
  Object.assign(s.settings, { salary: 100, payday: 1, salaryAuto: true, salaryLast: '2020-01' });
  assert.equal(M.dueSalaries(s, new Date('2026-12-02T10:00:00').getTime()).tx.length, 12);
  s.settings.salaryLast = '2026-10';
  s.tx.push({ id: 'm', kind: 'income', amount: 100, ts: Date.now(), account: 'acc_cash', cat: 'salary', method: 'cash', auto: 'salary-2026-11' });
  const r = M.dueSalaries(s, new Date('2026-12-02T10:00:00').getTime());
  assert.deepEqual(r.tx.map((x) => x.auto), ['salary-2026-12'], 'November already added by hand');
});

test('repair removes duplicate auto-salary entries and bad payday/account settings', () => {
  const s = M.defaultState();
  s.settings.payday = 99; s.settings.salaryAccount = 'ghost'; s.settings.salaryLast = 'x';
  const mk = (id) => ({ id, kind: 'income', amount: 5, ts: Date.now(), account: 'acc_cash', cat: 'salary', method: 'cash', auto: 'salary-2026-12' });
  s.tx = [mk('a'), mk('b')];
  const r = M.repair(s);
  assert.equal(r.state.tx.length, 1); assert.equal(r.state.settings.payday, 25); assert.equal(r.state.settings.salaryAccount, ''); assert.equal(r.state.settings.salaryLast, '');
});

test('custom categories: grouped, counted in the right plan bucket, repaired, survive repair of transactions', () => {
  const s = M.defaultState();
  const ts = new Date('2026-11-05T10:00:00').getTime();
  s.categories = [
    { id: 'c1', name: 'Gopay top-up fee', kind: 'expense', bucket: 'fun', group: 'ewallet' },
    { id: 'c2', name: 'Cashback', kind: 'income', group: 'ewallet' },
    { id: 'bad', name: '  ', kind: 'expense' }, { id: 'c3', name: 'X', kind: 'expense', bucket: 'nonsense', group: 'moon' },
  ];
  s.tx = [
    { id: 't1', kind: 'expense', amount: 7500, ts, account: 'acc_cash', cat: 'c1', method: 'cash' },
    { id: 't2', kind: 'income', amount: 3000, ts, account: 'acc_cash', cat: 'c2', method: 'cash' },
    { id: 't3', kind: 'expense', amount: 100, ts, account: 'acc_cash', cat: 'c2', method: 'cash' },   // income category used on an expense -> Other
  ];
  const r = M.repair(s);
  assert.equal(r.state.categories.length, 3, 'blank-named category dropped'); assert.equal(r.state.categories[2].bucket, 'needs'); assert.equal(r.state.categories[2].group, '');
  assert.equal(r.state.tx[0].cat, 'c1'); assert.equal(r.state.tx[1].cat, 'c2'); assert.equal(r.state.tx[2].cat, 'other');
  const m = M.monthSummary(r.state, '2026-11');
  assert.equal(m.buckets.fun, 7500); assert.equal(m.byCat.c1, 7500); assert.equal(m.incomeByCat.c2, 3000);
  assert.equal(M.catBucket('c1', r.state), 'fun'); assert.equal(M.catBucket('food', r.state), 'needs');
  assert.ok(M.CATEGORIES.some((c) => c.group === 'bank') && M.INCOME_GROUP.interest === 'bank', 'built-in bank categories exist');
});

console.log(`\n${passed} tests passed` + (process.exitCode ? ' — SOME FAILED' : ''));
