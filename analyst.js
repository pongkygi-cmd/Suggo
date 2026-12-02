/* Sugo – "AI analyst": an on-device rule engine that scores money health against the 50/20/15/10/5 plan.
   Pure logic. Returns finding ids + numeric params; the UI translates them. */
(function (root) {
  'use strict';
  const U = (root.Sugo && root.Sugo.util) || require('./util.js');
  const M = (root.Sugo && root.Sugo.model) || require('./model.js');
  const A = {};

  A.WEIGHTS = { needs: 30, saving: 25, emergency: 15, charity: 10, fun: 10, flow: 10 };

  /**
   * @param s   state
   * @param mk  month key "YYYY-MM"
   * @param now timestamp (for "month in progress" grace)
   */
  A.analyze = function analyze(s, mk, now) {
    now = now || Date.now();
    const m = M.monthSummary(s, mk);
    const base = s.settings.salary > 0 ? s.settings.salary : m.income;
    const baseSource = s.settings.salary > 0 ? 'salary' : 'income';
    const hasData = m.income > 0 || m.spent > 0 || m.buckets.saving > 0 || m.buckets.emergency > 0;
    const isCurrent = U.monthKey(now) === mk;
    const progress = isCurrent ? U.clamp(new Date(now).getDate() / M.daysInMonth(mk), 0.01, 1) : 1;

    const buckets = {};
    M.BUCKETS.forEach((k) => {
      const planAmt = U.round2((base * M.PLAN[k]) / 100);
      const actual = U.round2(m.buckets[k]);
      const actualPct = base > 0 ? (actual / base) * 100 : 0;
      buckets[k] = { plan: M.PLAN[k], planAmt, actual, actualPct: U.round2(actualPct), diff: U.round2(actualPct - M.PLAN[k]), diffAmt: U.round2(actual - planAmt) };
    });
    const allocated = U.sum(M.BUCKETS, (k) => buckets[k].actual);
    const free = base > 0 ? Math.max(0, U.round2(base - allocated)) : 0;

    const res = { mk, base, baseSource, hasData, isCurrent, progress, income: m.income, spent: m.spent, buckets, free, daysOver: m.daysOver, debtPaid: m.debtPaid, byCat: m.byCat, incomeByCat: m.incomeByCat, findings: [], score: null, level: 'unknown' };
    const add = (id, sev, p) => res.findings.push({ id, sev, p: p || {} });

    if (!(base > 0)) { add('noBase', 'info'); return res; }
    if (!hasData) return res;

    const r0 = (n) => Math.round(n);
    const comps = {};

    // needs
    const n = buckets.needs;
    comps.needs = n.actualPct <= 50 ? 1 : Math.max(0, 1 - (n.actualPct - 50) / 30);
    add('needs', n.actualPct > 60 ? 'bad' : n.actualPct > 50 ? 'warn' : 'good', { pct: r0(n.actualPct), plan: 50, overAmt: Math.max(0, n.diffAmt), actualAmt: n.actual, plannedAmt: n.planAmt });

    // saving / emergency / charity (shortfalls are forgiven early in the month)
    ['saving', 'emergency', 'charity'].forEach((k) => {
      const b = buckets[k];
      const ratio = b.planAmt > 0 ? Math.min(1, b.actual / b.planAmt) : 1;
      comps[k] = Math.max(ratio, 1 - progress);
      const gap = Math.max(0, b.planAmt - b.actual);
      const early = isCurrent && progress < 0.5;
      const sev = ratio >= 1 ? 'good' : ratio >= 0.5 || early ? 'info' : 'warn';
      add(k, sev, { pct: r0(b.actualPct), plan: b.plan, gapAmt: gap, actualAmt: b.actual, plannedAmt: b.planAmt });
    });

    // fun
    const f = buckets.fun;
    comps.fun = f.actualPct <= 5 ? 1 : Math.max(0, 1 - (f.actualPct - 5) / 15);
    add('fun', f.actualPct > 10 ? 'bad' : f.actualPct > 5 ? 'warn' : 'good', { pct: r0(f.actualPct), plan: 5, overAmt: Math.max(0, f.diffAmt), actualAmt: f.actual, plannedAmt: f.planAmt });

    // cash-flow: are we spending more than we earn?
    const ref = m.income > 0 ? m.income : base;
    comps.flow = m.spent <= ref ? 1 : Math.max(0, 1 - ((m.spent - ref) / ref) * 2);
    add('flow', m.spent > ref ? 'bad' : 'good', { overAmt: Math.max(0, m.spent - ref), actualAmt: m.spent, plannedAmt: ref });

    // extra signals (do not change the score)
    if (m.daysOver > 0) add('dailyOver', m.daysOver >= 5 ? 'bad' : 'warn', { days: m.daysOver, limitAmt: s.settings.dailyLimit });
    const debtPct = (m.debtPaid / base) * 100;
    if (debtPct > 30) add('debtLoad', debtPct > 40 ? 'bad' : 'warn', { pct: r0(debtPct) });
    const today = U.dayKey(now);
    const overdue = s.debts.filter((d) => d.dir === 'owe' && M.isOverdue(d, today));
    if (overdue.length) add('overdue', 'bad', { n: overdue.length, totalAmt: U.sum(overdue, (d) => M.debtRemaining(d)) });

    let score = 0;
    Object.keys(A.WEIGHTS).forEach((k) => { score += A.WEIGHTS[k] * U.clamp(comps[k], 0, 1); });
    res.score = Math.round(U.clamp(score, 0, 100));
    res.level = res.score >= 75 ? 'healthy' : res.score >= 50 ? 'caution' : 'unhealthy';
    res.comps = comps;
    return res;
  };

  /** Ordered list of ids that deserve a suggestion (non-good, worst first). */
  A.suggestions = (res) => {
    const order = { bad: 0, warn: 1, info: 2 };
    return res.findings.filter((f) => f.sev !== 'good').sort((a, b) => order[a.sev] - order[b.sev]);
  };

  root.Sugo = root.Sugo || {};
  root.Sugo.analyst = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
