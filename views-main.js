/* Sugo – pages: Home, Cash flow, Debts, Savings, Wish list. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const A = root.Sugo.analyst;
  const S = root.Sugo.store;
  const C = root.Sugo.charts;
  const ui = root.Sugo.ui;
  const F = root.Sugo.flows;
  const t = ui.t;
  const esc = U.esc;
  const V = (root.Sugo.views = root.Sugo.views || {});

  /* shared UI state (not persisted) */
  const st = (ui.state = { selDay: U.dayKey(Date.now()), month: U.monthKey(Date.now()), tab: 'plan', showAccounts: false, debtFilter: 'all', showPaid: false, report: null });

  const bar = (pct, cls) => `<div class="meter ${cls || ''}"><i style="width:${U.clamp(pct, 0, 100)}%"></i></div>`;
  const catColor = (cat) => M.BUCKET_COLORS[M.catBucket(cat, S.get())] || '#94c9dc';
  const txTitle = (x) => {
    if (x.note) return x.note;
    if (x.kind === 'transfer') return t('transfer');
    return x.kind === 'income' ? ui.incomeCatName(x.cat) : ui.catName(x.cat);
  };
  const accName = (id) => { const a = S.get().accounts.find((x) => x.id === id); return a ? a.name : ''; };

  function txRow(x) {
    const isT = x.kind === 'transfer';
    const icon = isT ? 'swap' : x.kind === 'income' ? 'brief' : (M.catById(x.cat) || {}).icon || 'tag';
    const color = isT ? '#94c9dc' : x.kind === 'income' ? '#d4f545' : catColor(x.cat);
    const sub = isT ? `${accName(x.account)} → ${accName(x.to)}` : `${ui.methodName(x.method)} · ${accName(x.account)}`;
    const amt = isT ? ui.money(x.amount) : ui.money(x.kind === 'income' ? x.amount : -x.amount, true);
    return `<button class="tx" data-act="editTx" data-id="${esc(x.id)}">
      <span class="ico" style="background:${color}">${ui.icon(icon, 18)}</span>
      <span class="tx-main"><b>${esc(txTitle(x))}</b><small>${esc(sub)}</small></span>
      <span class="tx-side"><b class="${x.kind}">${esc(amt)}</b><small>${U.timeKey(x.ts)}</small></span></button>`;
  }

  const editTx = (el) => {
    const x = S.get().tx.find((q) => q.id === el.dataset.id);
    if (!x) return;
    if (x.kind === 'transfer') F.transferSheet(x); else F.txSheet(x);
  };

  /* ===================== HOME ===================== */
  V.home = {
    nav: 'home', bar: true,
    render() {
      const s = S.get();
      const today = U.dayKey(Date.now());
      const total = M.totalBalance(s);
      const exp = M.txOfDay(s, today).filter((x) => x.kind === 'expense').reverse();
      const spent = U.sum(exp, (x) => x.amount);
      const limit = s.settings.dailyLimit;
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const an = A.analyze(s, U.monthKey(Date.now()));
      const pots = s.pots.map((p) => ({ p, b: M.potBalance(s, p.id) })).filter((x) => x.b !== 0).slice(0, 2);
      const wish = s.wishes.find((w) => M.wishPct(w) < 100) || s.wishes[0];
      const open = s.debts.filter((d) => d.dir === 'owe' && M.debtRemaining(d) > 0);
      const owedTotal = U.sum(open, (d) => M.debtRemaining(d));

      const hide = s.settings.hideBalance;
      const collapsedExp = s.settings.expenseCollapsed;
      const accounts = st.showAccounts
        ? `<div class="acc-list">${s.accounts.map((a) => `<button class="acc-row" data-act="editAcc" data-id="${esc(a.id)}"><span class="acc-name">${esc(a.name)}</span><i>:</i><b>${esc(hide ? ui.masked() : ui.money(M.accountBalance(s, a.id)))}</b></button>`).join('')}
           <button class="link" data-act="addAcc">+ ${esc(t('add_account'))}</button></div>`
        : '';
      const healthTxt = an.level === 'unknown' ? t('health_none') : `${t('v_' + an.level)} · ${an.score}/100`;

      return `<div class="stack">
        <section class="card blue" data-act="toggleAcc" role="button" tabindex="0" aria-expanded="${st.showAccounts}">
          <div class="card-top"><h2>${esc(t('total_balance'))}</h2>
            <span class="card-tools"><button type="button" class="eye" data-act="toggleHide" aria-pressed="${hide}" aria-label="${esc(t(hide ? 'show_balance' : 'hide_balance'))}">${ui.icon(hide ? 'eyeoff' : 'eye', 20)}</button>
            <span class="chev ${st.showAccounts ? 'open' : ''}">${ui.icon('down', 18)}</span></span></div>
          <div class="big-num">${esc(hide ? ui.masked() : ui.money(total))}</div>${accounts}
        </section>

        <section class="card coral">
          <div class="card-top" data-act="toggleExpense" role="button" tabindex="0" aria-expanded="${!collapsedExp}"><h2>${esc(t('today_expense'))}</h2><span class="chev ${collapsedExp ? '' : 'open'}">${ui.icon('down', 18)}</span></div>
          <div class="big-num lime">${esc(ui.money(-spent))}</div>
          ${collapsedExp ? '' : `<div class="limit-head"><b>${esc(t('daily_limit'))}</b></div>
          <div class="limit-row"><span>${esc(ui.money(limit))} ${esc(t('limit'))}</span><span>${pct}% ${esc(t('used'))}</span></div>
          ${bar(pct, pct > 100 ? 'over' : '')}
          ${pct > 100 ? `<p class="warn-line">${esc(t('over_limit'))}</p>` : ''}
          <div class="mini-list">${exp.length ? exp.slice(0, 5).map((x) => `<button class="mini" data-act="editTx" data-id="${esc(x.id)}"><span>${esc(txTitle(x))}</span><time>${U.timeKey(x.ts)}</time><b>${esc(ui.money(-x.amount))}</b></button>`).join('') : `<p class="empty-dark">${esc(t('no_expense_today'))}</p>`}
          ${exp.length > 5 ? `<button class="link dark" data-go="cashflow">${esc(t('see_all'))}</button>` : ''}</div>`}
        </section>

        <div class="row2">
          <button class="tile lime" data-go="savings"><h3>${esc(t('saving'))}</h3><div class="tile-num">${esc(ui.money(M.totalSavings(s)))}</div>
            ${pots.map((x) => `<div class="tile-line"><span>${esc(x.p.name)}</span><b>${esc(ui.money(x.b))}</b></div>`).join('')}</button>
          <button class="tile navy" data-go="wish"><h3>${esc(t('wish_list'))}</h3>
            ${wish ? `<div class="tile-title">${esc(wish.name)}</div><div class="tile-sub">${esc(ui.money(wish.target))}</div><div class="tile-sub">${100 - M.wishPct(wish)}% ${esc(t('to_go'))}</div>${bar(M.wishPct(wish), 'blue')}` : `<div class="tile-sub">${esc(t('add_wish'))}</div>`}</button>
        </div>

        <button class="strip health ${an.level}" data-go="chart"><span class="dot"></span><span><small>${esc(t('ai_analyst'))}</small><b>${esc(healthTxt)}</b></span>${ui.icon('chev', 18)}</button>
        <button class="strip" data-go="debts"><span class="ico sm" style="background:#f26a3d">${ui.icon('bank', 16)}</span><span><small>${esc(t('debts'))}</small><b>${esc(ui.money(owedTotal))} · ${open.length} ${esc(t('active'))}</b></span>${ui.icon('chev', 18)}</button>
      </div>`;
    },
    actions: {
      toggleAcc() { st.showAccounts = !st.showAccounts; root.Sugo.app.render(); },
      toggleHide() { S.setSetting('hideBalance', !S.get().settings.hideBalance); },
      toggleExpense() { S.setSetting('expenseCollapsed', !S.get().settings.expenseCollapsed); },
      editAcc(el) { const a = S.get().accounts.find((x) => x.id === el.dataset.id); if (a) F.accountSheet(a); },
      addAcc() { F.accountSheet(null); },
      editTx,
    },
  };

  /* ===================== CASH FLOW (daily tracker) ===================== */
  const pills = (active) => `<div class="pills"><button class="${active === 'activity' ? 'on' : ''}" data-go="cashflow">${esc(t('activity'))}</button><button class="${active === 'debts' ? 'on' : ''}" data-go="debts">${esc(t('debts'))}</button></div>`;

  V.cashflow = {
    nav: 'cashflow', bar: true,
    render() {
      const s = S.get();
      const day = st.selDay;
      const start = U.addDays(day, -U.dayOfWeek(day));
      const days = [0, 1, 2, 3, 4, 5, 6].map((i) => U.addDays(start, i));
      const list = M.txOfDay(s, day).reverse();
      const tot = M.dayTotals(s, day);
      const limit = s.settings.dailyLimit;
      const pct = limit > 0 ? Math.round((tot.expense / limit) * 100) : 0;
      return `<div class="page">
        <header class="page-head"><div><h1>${esc(t('daily_tracker'))}</h1><p>${esc(ui.dateLong(day))}</p></div>
          <label class="icon-btn cal" aria-label="${esc(t('date'))}">${ui.icon('cal', 18)}<input type="date" value="${day}" data-chg="setDate"></label></header>
        ${pills('activity')}
        <div class="week"><button class="icon-btn sm" data-act="prevWeek" aria-label="prev">${ui.icon('back', 16)}</button>
          ${days.map((k) => `<button class="day${k === day ? ' on' : ''}" data-act="pickDay" data-d="${k}"><b>${Number(k.slice(8))}</b><small>${esc(ui.weekday(k))}</small></button>`).join('')}
          <button class="icon-btn sm" data-act="nextWeek" aria-label="next">${ui.icon('chev', 16)}</button></div>
        <div class="row2">
          <div class="tile lime"><h3>${esc(t('cash_in'))} ${ui.icon('arrowU', 14)}</h3><div class="tile-num">${esc(ui.money(tot.income, true))}</div></div>
          <div class="tile blue"><h3>${esc(t('expense'))} ${ui.icon('arrowD', 14)}</h3><div class="tile-num">${esc(ui.money(-tot.expense))}</div></div>
        </div>
        <section class="card outline"><h3>${esc(t('daily_limit'))}</h3>
          <div class="limit-row"><span>${esc(ui.money(limit))} ${esc(t('limit'))}</span><span>${pct}% ${esc(t('used'))}</span></div>${bar(pct, pct > 100 ? 'over' : '')}</section>
        <h3 class="sec">${esc(day === U.dayKey(Date.now()) ? t('todays_activity') : t('activity'))}</h3>
        <div class="tx-list">${list.length ? list.map(txRow).join('') : `<p class="empty">${esc(t('no_activity'))}</p>`}</div>
      </div>`;
    },
    actions: {
      pickDay(el) { st.selDay = el.dataset.d; root.Sugo.app.render(); },
      prevWeek() { st.selDay = U.addDays(st.selDay, -7); root.Sugo.app.render(); },
      nextWeek() { st.selDay = U.addDays(st.selDay, 7); root.Sugo.app.render(); },
      setDate(el) { if (U.isDayKey(el.value)) { st.selDay = el.value; root.Sugo.app.render(); } },
      editTx,
    },
  };

  /* ===================== DEBTS / PAY LATER / KPR / CREDIT ===================== */
  V.debts = {
    nav: 'cashflow', bar: false,
    render() {
      const s = S.get();
      const today = U.dayKey(Date.now());
      const f = st.debtFilter;
      const mine = s.debts.filter((d) => d.dir === 'owe');
      const theirs = s.debts.filter((d) => d.dir === 'owed');
      const match = (d) => f === 'all' || d.type === f;
      const active = (d) => M.debtRemaining(d) > 0;
      const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');
      const totalOwe = U.sum(mine.filter(active), (d) => M.debtRemaining(d));
      const totalOwed = U.sum(theirs.filter(active), (d) => M.debtRemaining(d));
      const row = (d) => {
        const rem = M.debtRemaining(d); const paid = M.debtPaid(d);
        const over = M.isOverdue(d, today);
        const pct = Math.round((paid / d.amount) * 100);
        return `<article class="debt${over ? ' overdue' : ''}${rem === 0 ? ' done' : ''}">
          <div class="debt-fmt"><b>${esc(d.name)}</b><span> – ${esc(ui.money(rem > 0 ? rem : d.amount))}</span><span> – ${esc(d.due ? ui.date(d.due) : t('no_date'))}</span></div>
          <div class="debt-meta"><span class="chip sm">${esc(t('debt_' + d.type))}</span>${over ? `<span class="chip sm bad">${esc(t('overdue'))}</span>` : ''}${rem === 0 ? `<span class="chip sm ok">${esc(t('paid_off'))}</span>` : `<small>${esc(ui.money(paid))} / ${esc(ui.money(d.amount))}</small>`}</div>
          ${bar(pct, 'blue')}
          <div class="debt-actions">${rem > 0 ? `<button class="btn mini-btn primary" data-act="pay" data-id="${esc(d.id)}">${esc(d.dir === 'owed' ? t('receive') : t('pay'))}</button>` : ''}<button class="btn mini-btn ghost" data-act="editDebt" data-id="${esc(d.id)}">${esc(t('edit'))}</button></div></article>`;
      };
      const open = mine.filter((d) => match(d) && active(d)).sort(byDue);
      const done = mine.filter((d) => match(d) && !active(d));
      const recv = theirs.filter((d) => match(d));
      const filters = ['all'].concat(M.DEBT_TYPES);
      return `<div class="page">
        <header class="page-head"><div><h1>${esc(t('debts'))}</h1><p>Hutang · PayLater · KPR · Credit</p></div><button class="icon-btn lime" data-act="addDebt" aria-label="${esc(t('add_debt'))}">${ui.icon('plus', 18)}</button></header>
        ${pills('debts')}
        <div class="row2"><div class="tile coral"><h3>${esc(t('total_owe'))}</h3><div class="tile-num sm">${esc(ui.money(totalOwe))}</div></div>
          <div class="tile lime"><h3>${esc(t('total_owed'))}</h3><div class="tile-num sm">${esc(ui.money(totalOwed))}</div></div></div>
        <div class="chips scroll">${filters.map((k) => `<button class="chip${k === f ? ' on' : ''}" data-act="filter" data-k="${k}">${esc(k === 'all' ? t('all') : t('debt_' + k))}</button>`).join('')}</div>
        <p class="hint">${esc(t('debt_format'))}</p>
        <div class="debt-list">${open.length ? open.map(row).join('') : `<p class="empty">${esc(t('no_debts'))}</p>`}</div>
        ${recv.length ? `<h3 class="sec">${esc(t('requests'))}</h3><div class="debt-list">${recv.map(row).join('')}</div>` : ''}
        ${done.length ? `<button class="link" data-act="togglePaid">${esc(st.showPaid ? t('hide_paid') : t('show_paid'))} (${done.length})</button>${st.showPaid ? `<div class="debt-list">${done.map(row).join('')}</div>` : ''}` : ''}
      </div>`;
    },
    actions: {
      addDebt() { F.debtSheet(null); },
      editDebt(el) { const d = S.get().debts.find((x) => x.id === el.dataset.id); if (d) F.debtSheet(d); },
      pay(el) { const d = S.get().debts.find((x) => x.id === el.dataset.id); if (d) F.paySheet(d); },
      filter(el) { st.debtFilter = el.dataset.k; root.Sugo.app.render(); },
      togglePaid() { st.showPaid = !st.showPaid; root.Sugo.app.render(); },
    },
  };

  /* ===================== SAVINGS ===================== */
  V.savings = {
    nav: 'home', bar: false,
    render() {
      const s = S.get();
      const entries = s.savingEntries.slice().sort((a, b) => a.ts - b.ts);
      let run = 0;
      const series = entries.map((e) => (run += e.amount));
      const mk = U.monthKey(Date.now());
      const prevTotal = U.sum(entries.filter((e) => U.monthKey(e.ts) < mk), (e) => e.amount);
      const total = M.totalSavings(s);
      const growth = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;
      const groups = {};
      entries.slice().reverse().forEach((e) => { (groups[U.dayKey(e.ts)] = groups[U.dayKey(e.ts)] || []).push(e); });
      const potName = (id) => (s.pots.find((p) => p.id === id) || {}).name || '';
      return `<div class="page">
        <header class="page-head"><button class="icon-btn" data-go="home" aria-label="${esc(t('back'))}">${ui.icon('back', 18)}</button><div><h1>${esc(t('savings_history'))}</h1></div><button class="icon-btn lime" data-act="addSaving" aria-label="${esc(t('add_saving'))}">${ui.icon('plus', 18)}</button></header>
        <section class="card lime-card"><small>${esc(t('total_saved'))}</small><div class="big-num dark">${esc(ui.money(total))}</div>${C.sparkline(series, '#0b1316')}
          <small>${esc(t('growth_month'))}: ${growth == null ? '—' : (growth >= 0 ? '+' : '') + growth.toFixed(1) + '%'}</small></section>
        <h3 class="sec">${esc(t('saving_method'))}</h3>
        <div class="pot-list">${s.pots.map((p) => `<button class="pot" data-act="editPot" data-id="${esc(p.id)}"><span class="ico" style="background:#d4f545">${ui.icon('piggy', 18)}</span><b>${esc(p.name)}</b><span>${esc(ui.money(M.potBalance(s, p.id)))}</span></button>`).join('')}
          <button class="link" data-act="addPot">+ ${esc(t('add_method'))}</button></div>
        ${Object.keys(groups).map((k) => `<h3 class="sec">${esc(ui.date(k))}</h3>${groups[k].map((e) => `<button class="tx" data-act="delSaving" data-id="${esc(e.id)}"><span class="ico" style="background:${e.bucket === 'emergency' ? '#f26a3d' : '#d4f545'}">${ui.icon('piggy', 18)}</span>
          <span class="tx-main"><b>${esc(e.note || t('b_' + e.bucket))}</b><small>${esc(potName(e.pot))} · ${esc(t('b_' + e.bucket))}${e.account ? ' · ' + esc(accName(e.account)) : ''}</small></span>
          <span class="tx-side"><b class="${e.amount < 0 ? 'expense' : 'income'}">${esc(ui.money(e.amount, true))}</b></span></button>`).join('')}`).join('') || `<p class="empty">${esc(t('no_savings'))}</p>`}
      </div>`;
    },
    actions: {
      addSaving() { F.savingSheet(); },
      addPot() { ui.prompt(t('add_method'), t('method_name'), (n) => S.addPot(n)); },
      editPot(el) { const p = S.get().pots.find((x) => x.id === el.dataset.id); if (p) F.potSheet(p); },
      delSaving(el) { ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteSaving(el.dataset.id); ui.toast(t('deleted')); }); },
    },
  };

  /* ===================== WISH LIST ===================== */
  V.wish = {
    nav: 'home', bar: false,
    render() {
      const s = S.get();
      return `<div class="page">
        <header class="page-head"><button class="icon-btn" data-go="home" aria-label="${esc(t('back'))}">${ui.icon('back', 18)}</button><div><h1>${esc(t('my_wish_list'))}</h1></div><button class="icon-btn lime" data-act="addWish" aria-label="${esc(t('add_wish'))}">${ui.icon('plus', 18)}</button></header>
        ${s.wishes.length ? s.wishes.map((w, i) => {
          const pct = M.wishPct(w);
          const hero = i === 0 && w.image;
          return `<button class="wish${hero ? ' hero' : ''}" data-act="openWish" data-id="${esc(w.id)}">
            ${w.image ? `<img class="wish-img" alt="" src="${esc(w.image)}">` : `<span class="wish-ph">${ui.icon('image', 26)}</span>`}
            <span class="wish-body"><b>${esc(w.name)}</b>${w.note ? `<em>${esc(w.note)}</em>` : ''}<small>${esc(ui.money(M.wishSaved(w)))} / ${esc(ui.money(w.target))}</small>${bar(pct, pct >= 100 ? '' : 'blue')}<small>${pct >= 100 ? esc(t('goal_reached')) : (100 - pct) + '% ' + esc(t('to_go'))}</small></span></button>`;
        }).join('') : `<p class="empty">${esc(t('no_wishes'))}</p>`}
        <button class="btn primary block" data-act="addWish">${esc(t('add_new_wish'))}</button>
      </div>`;
    },
    actions: {
      addWish() { F.wishSheet(null); },
      openWish(el) { const w = S.get().wishes.find((x) => x.id === el.dataset.id); if (w) F.wishContributeSheet(w); },
    },
  };
})(window);
