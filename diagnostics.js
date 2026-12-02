/* Sugo – built-in diagnostics agent.
   Runs self-checks (storage, data integrity, budget math, i18n, DOM, every page render, chart edge cases,
   analyst sanity, runtime errors), auto-repairs data problems (with an undo snapshot) and produces a copyable bug report. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const A = root.Sugo.analyst;
  const S = root.Sugo.store;
  const C = root.Sugo.charts;
  const I = root.Sugo.i18n;
  const D = {};
  const t = (k, p) => I.t(k, p);

  D.FINDING_IDS = ['noBase', 'needs', 'saving', 'emergency', 'charity', 'fun', 'flow', 'dailyOver', 'debtLoad', 'overdue'];

  D.run = function run() {
    const checks = [];
    const add = (id, status, label, detail) => checks.push({ id, status, label, detail: detail || '' });
    const guard = (id, label, fn) => { try { fn(); } catch (e) { S.logError(e, 'diag:' + id); add(id, 'fail', label, String((e && e.message) || e)); } };
    const prev = (() => { try { return JSON.parse(S.kv.get(S.KEYS.report) || 'null'); } catch (e) { return null; } })();
    const sinceTs = prev ? prev.ts : 0;
    const fixes = [];

    // 1. storage
    guard('storage', t('dg_storage'), () => {
      const k = 'sugo.diag.probe';
      const wrote = S.kv.set(k, 'ok');
      const read = S.kv.get(k) === 'ok';
      S.kv.del(k);
      add('storage', wrote && read && S.lastSaveOk() ? 'pass' : 'warn', t('dg_storage'), wrote && read ? '' : 'localStorage unavailable – data lives in memory only');
    });

    // 2. data integrity (+ auto-fix)
    guard('data', t('dg_data'), () => {
      const before = S.get();
      const r = M.repair(U.clone(before));
      if (!r.applied.length) { add('data', 'pass', t('dg_data'), `${before.tx.length} tx · ${before.accounts.length} accounts`); return; }
      S.pushUndo('diagnostics', r.applied);
      S.replace(r.state);
      r.applied.forEach((a) => fixes.push({ code: a.code, count: a.count, label: t('fix_' + a.code) }));
      add('data', 'warn', t('dg_data'), r.applied.map((a) => `${a.code}×${a.count}`).join(', '));
      const again = M.repair(U.clone(S.get()));
      add('verify', again.applied.length ? 'fail' : 'pass', t('dg_verify'), again.applied.length ? JSON.stringify(again.applied) : '');
    });

    // 3. the 50/20/15/10/5 plan must add up to 100
    guard('plan', t('dg_plan'), () => {
      const sum = U.sum(M.BUCKETS, (k) => M.PLAN[k]);
      add('plan', sum === 100 ? 'pass' : 'fail', t('dg_plan'), sum === 100 ? '50/20/15/10/5' : 'sum=' + sum);
    });

    // 4. translations: both languages have the same keys
    guard('i18n', t('dg_i18n'), () => {
      const en = Object.keys(I.dict.en); const id = Object.keys(I.dict.id);
      const missing = en.filter((k) => !(k in I.dict.id)).concat(id.filter((k) => !(k in I.dict.en)));
      const need = [];
      D.FINDING_IDS.forEach((x) => { if (!('f_' + x in I.dict.en)) need.push('f_' + x); if (x !== 'noBase' || true) { if (!('s_' + x in I.dict.en)) need.push('s_' + x); } });
      M.CATEGORIES.forEach((c) => { if (!('cat_' + c.id in I.dict.en)) need.push('cat_' + c.id); });
      ['debt'].forEach((c) => { if (!('cat_' + c in I.dict.en)) need.push('cat_' + c); });
      const bad = missing.concat(need);
      add('i18n', bad.length ? 'fail' : 'pass', t('dg_i18n'), bad.length ? bad.slice(0, 8).join(', ') : `${en.length} keys × 2`);
    });

    // 5. DOM skeleton
    guard('dom', t('dg_dom'), () => {
      const ids = ['app', 'view', 'nav', 'bar', 'sheet-root', 'toast'];
      const miss = ids.filter((x) => !document.getElementById(x));
      add('dom', miss.length ? 'fail' : 'pass', t('dg_dom'), miss.join(', '));
    });

    // 6. every page renders without errors / "undefined" / "NaN"
    guard('render', t('dg_render'), () => {
      const routes = root.Sugo.app.routes;
      const probs = [];
      Object.keys(routes).forEach((name) => {
        try {
          const html = routes[name].render();
          const box = document.createElement('div');
          box.innerHTML = html;
          const text = box.textContent || '';
          if (/undefined|NaN|Infinity|\[object/.test(text)) probs.push(name + ': bad text "' + (text.match(/.{0,20}(undefined|NaN|Infinity|\[object).{0,10}/) || [''])[0] + '"');
          box.querySelectorAll('[data-act]').forEach((el) => {
            const a = el.dataset.act;
            const h = routes[name].actions || {};
            const ch = routes[name].changes || {};
            if (!h[a] && !ch[a]) probs.push(name + ': no handler for ' + a);
          });
        } catch (e) { probs.push(name + ': ' + ((e && e.message) || e)); }
      });
      add('render', probs.length ? 'fail' : 'pass', t('dg_render'), probs.length ? probs.join(' | ') : Object.keys(routes).length + ' pages');
    });

    // 7. balances
    guard('balance', t('dg_balance'), () => {
      const s = S.get();
      const vals = s.accounts.map((a) => M.accountBalance(s, a.id));
      const total = M.totalBalance(s);
      if (!vals.every(Number.isFinite) || !Number.isFinite(total)) return add('balance', 'fail', t('dg_balance'), 'non-finite balance');
      const neg = s.accounts.filter((a) => M.accountBalance(s, a.id) < 0).map((a) => a.name);
      add('balance', neg.length ? 'warn' : 'pass', t('dg_balance'), neg.length ? 'negative: ' + neg.join(', ') : '');
    });

    // 8. charts edge cases
    guard('charts', t('dg_charts'), () => {
      const samples = [C.donut([]), C.donut([{ value: 1, color: '#fff' }]), C.donut([{ value: NaN, color: '#fff' }, { value: 3, color: '#000' }, { value: 0, color: '#111' }]), C.sparkline([]), C.sparkline([5]), C.sparkline([1, 1, 1])];
      const bad = samples.filter((x) => /NaN|Infinity|undefined/.test(x)).length;
      add('charts', bad ? 'fail' : 'pass', t('dg_charts'), bad ? bad + ' charts have invalid numbers' : '');
    });

    // 9. analyst sanity
    guard('analyst', t('dg_analyst'), () => {
      const an = A.analyze(S.get(), U.monthKey(Date.now()));
      const ok = (an.score === null || (Number.isFinite(an.score) && an.score >= 0 && an.score <= 100)) &&
        M.BUCKETS.every((k) => Number.isFinite(an.buckets[k].actual) && Number.isFinite(an.buckets[k].actualPct));
      add('analyst', ok ? 'pass' : 'fail', t('dg_analyst'), ok ? `${an.level}${an.score == null ? '' : ' ' + an.score}` : 'invalid score');
    });

    // 10. input parser
    guard('parser', t('dg_parser'), () => {
      const cases = [['1.500.000', 1500000], ['1,500,000', 1500000], ['12,5', 12.5], ['12.5', 12.5], ['Rp 20.000', 20000], ['', NaN], ['abc', NaN]];
      const bad = cases.filter(([i, o]) => { const r = U.parseAmount(i); return Number.isNaN(o) ? !Number.isNaN(r) : r !== o; });
      add('parser', bad.length ? 'fail' : 'pass', t('dg_parser'), bad.map((b) => b[0]).join(', '));
    });

    // 11. storage size
    guard('size', t('dg_size'), () => {
      const kb = Math.round(JSON.stringify(S.get()).length / 1024);
      add('size', kb > 4000 ? 'warn' : 'pass', t('dg_size'), kb + ' KB' + (kb > 4000 ? ' – close to the browser limit, remove wish-list photos' : ''));
    });

    // 12. runtime errors since the last report
    const errs = S.errors().filter((e) => e.ts > sinceTs);
    add('errors', errs.length ? 'warn' : 'pass', t('dg_errors'), errs.length ? errs.length + ' – last: ' + errs[errs.length - 1].msg : '');

    const summary = { pass: 0, warn: 0, fail: 0, fixed: U.sum(fixes, (f) => f.count) };
    checks.forEach((c) => { summary[c.status] += 1; });
    const s = S.get();
    const report = {
      ts: Date.now(), version: M.VERSION, lang: I.getLang(),
      ua: (root.navigator && root.navigator.userAgent) || '',
      viewport: root.innerWidth + 'x' + root.innerHeight,
      counts: { accounts: s.accounts.length, tx: s.tx.length, pots: s.pots.length, savingEntries: s.savingEntries.length, wishes: s.wishes.length, debts: s.debts.length },
      checks, fixes, errors: errs.slice(-10), summary,
    };
    S.kv.set(S.KEYS.report, JSON.stringify(report));
    return report;
  };

  /** Plain-text bug report (no personal money data, only counts). */
  D.text = function text(r) {
    const L = [];
    L.push('SUGO BUG REPORT');
    L.push(`version: ${r.version}   time: ${new Date(r.ts).toISOString()}   lang: ${r.lang}`);
    L.push(`viewport: ${r.viewport}`);
    L.push(`agent: ${r.ua}`);
    L.push('data: ' + Object.keys(r.counts).map((k) => `${k}=${r.counts[k]}`).join(' '));
    L.push(`summary: pass=${r.summary.pass} warn=${r.summary.warn} fail=${r.summary.fail} auto-fixed=${r.summary.fixed}`);
    L.push('');
    L.push('CHECKS');
    r.checks.forEach((c) => L.push(`[${c.status.toUpperCase()}] ${c.id}${c.detail ? ' – ' + c.detail : ''}`));
    if (r.fixes.length) { L.push(''); L.push('AUTO-FIXES (undo available in Settings)'); r.fixes.forEach((f) => L.push(`- ${f.code} ×${f.count}`)); }
    if (r.errors.length) { L.push(''); L.push('RUNTIME ERRORS'); r.errors.forEach((e) => L.push(`- ${new Date(e.ts).toISOString()} ${e.msg} ${e.src || ''}`)); }
    return L.join('\n');
  };

  root.Sugo.diag = D;
})(window);
