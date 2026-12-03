/* Sugo – router, shell and boot. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const S = root.Sugo.store;
  const I = root.Sugo.i18n;
  const ui = root.Sugo.ui;
  const F = root.Sugo.flows;
  const V = root.Sugo.views;
  const t = ui.t;
  const esc = U.esc;

  const routes = { home: V.home, chart: V.chart, cashflow: V.cashflow, debts: V.debts, savings: V.savings, wish: V.wish, settings: V.settings };
  const NAV = [['home', 'home', 'nav_home'], ['chart', 'chart', 'nav_chart'], ['cashflow', 'wallet', 'nav_cashflow'], ['settings', 'gear', 'nav_settings']];

  let current = 'home';
  let lastRoute = null;
  const app = { routes, go, render };
  root.Sugo.app = app;

  const parse = () => { const m = String(root.location.hash).match(/^#\/(\w+)/); return m && routes[m[1]] ? m[1] : 'home'; };

  function go(name) {
    const h = '#/' + name;
    if (root.location.hash === h) render(); else root.location.hash = h;
  }

  function render() {
    const name = parse();
    const v = routes[name];
    const viewEl = document.getElementById('view');
    const keep = name === lastRoute ? viewEl.scrollTop : 0;
    current = name;
    try {
      viewEl.innerHTML = v.render();
    } catch (e) {
      S.logError(e, 'render:' + name);
      viewEl.innerHTML = `<div class="page"><section class="card dark-card center"><h3>${esc(t('err_generic'))}</h3><p class="muted">${esc(e && e.message)}</p>
        <button class="btn primary" data-go="settings">${esc(t('run_diagnostics'))}</button></section></div>`;
    }
    viewEl.scrollTop = keep;
    lastRoute = name;
    document.getElementById('nav').innerHTML = NAV.map(([key, icon, label]) => `<button class="nav-btn${v.nav === key ? ' on' : ''}" data-go="${key}" aria-label="${esc(t(label))}"${v.nav === key ? ' aria-current="page"' : ''}>${ui.icon(icon, 20)}<span>${esc(t(label))}</span></button>`).join('');
    const bar = document.getElementById('bar');
    bar.hidden = !v.bar;
    bar.innerHTML = `<button class="pill lime" data-bar="add">${ui.icon('arrowR', 16)} ${esc(t('add'))}</button><button class="pill sky" data-bar="transfer">${ui.icon('arrowU', 16)} ${esc(t('transfer'))}</button><button class="pill orange" data-bar="request">${ui.icon('arrowD', 16)} ${esc(t('request'))}</button>`;
    document.getElementById('app').dataset.route = name;
  }

  function safe(fn, label) {
    return function () { try { return fn.apply(this, arguments); } catch (e) { S.logError(e, label); ui.toast(t('err_generic')); } };
  }

  function boot() {
    const viewEl = document.getElementById('view');
    viewEl.addEventListener('click', safe((e) => {
      const el = e.target.closest('[data-act],[data-go]');
      if (!el || !viewEl.contains(el)) return;
      if (el.dataset.go) { go(el.dataset.go); return; }
      const fn = routes[current].actions && routes[current].actions[el.dataset.act];
      if (fn) fn(el, e);
    }, 'click'));
    viewEl.addEventListener('keydown', safe((e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); }
    }, 'key'));
    viewEl.addEventListener('change', safe((e) => {
      const el = e.target.closest('[data-chg]');
      if (!el) return;
      const r = routes[current];
      const fn = (r.changes && r.changes[el.dataset.chg]) || (r.actions && r.actions[el.dataset.chg]);
      if (fn) fn(el, e);
    }, 'change'));
    document.getElementById('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
    document.getElementById('bar').addEventListener('click', safe((e) => {
      const b = e.target.closest('[data-bar]');
      if (!b) return;
      if (b.dataset.bar === 'add') F.txSheet();
      else if (b.dataset.bar === 'transfer') F.transferSheet();
      else F.debtSheet(null, { dir: 'owed', type: 'hutang' });
    }, 'bar'));

    root.addEventListener('hashchange', render);
    root.addEventListener('error', (e) => S.logError(e.error || e.message, (e.filename || '') + ':' + (e.lineno || '')));
    root.addEventListener('unhandledrejection', (e) => S.logError(e.reason, 'promise'));

    S.load();
    I.setLang(S.get().settings.lang);
    S.subscribe(() => { I.setLang(S.get().settings.lang); render(); });
    render();

    if (!S.get().settings.onboarded) F.welcomeSheet();

    // automatic salary: add anything due on boot, when the app comes back to the foreground, and every 30 min
    const salaryCheck = safe(() => {
      const n = S.runSalary(Date.now());
      if (n) ui.toast(t('salary_added', { amount: ui.money(S.get().settings.salary) }));
    }, 'salary');
    salaryCheck();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') salaryCheck(); });
    setInterval(salaryCheck, 30 * 60 * 1000);

    // the diagnostics agent checks the app quietly once a day
    try {
      let last = 0;
      try { last = (JSON.parse(S.kv.get(S.KEYS.report) || 'null') || {}).ts || 0; } catch (_) { /* ignore */ }
      if (Date.now() - last > 24 * 3600 * 1000) {
        setTimeout(safe(() => {
          const r = root.Sugo.diag.run();
          if (r.summary.fixed) ui.toast(t('diag_fixed', { n: r.summary.fixed }));
        }, 'auto-diag'), 1500);
      }
    } catch (e) { S.logError(e, 'auto-diag'); }

    if (!root.SUGO_STANDALONE && 'serviceWorker' in navigator && /^https?:$/.test(root.location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch((e) => S.logError(e, 'sw'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
