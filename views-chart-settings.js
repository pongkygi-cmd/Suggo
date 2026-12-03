/* Sugo – pages: Analytics (plan vs real + AI analyst) and Settings. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const A = root.Sugo.analyst;
  const S = root.Sugo.store;
  const C = root.Sugo.charts;
  const I = root.Sugo.i18n;
  const ui = root.Sugo.ui;
  const F = root.Sugo.flows;
  const t = ui.t;
  const esc = U.esc;
  const V = root.Sugo.views;
  const st = ui.state;

  const PALETTE = ['#2f5bff', '#d4f545', '#f26a3d', '#94c9dc', '#f1f1ec', '#ff5757', '#7b8cff', '#9ad94a', '#ffb84d', '#c084fc', '#5eead4', '#8b9bb0'];
  const LEVEL_COLOR = { healthy: '#d4f545', caution: '#ffb84d', unhealthy: '#ff5757', unknown: '#8b9bb0' };

  function breakdown(map, nameFn) {
    const rows = Object.keys(map).filter((k) => map[k] > 0).map((k) => ({ k, v: map[k] })).sort((a, b) => b.v - a.v);
    const total = U.sum(rows, (r) => r.v);
    rows.forEach((r, i) => { r.color = PALETTE[i % PALETTE.length]; r.pct = total > 0 ? (r.v / total) * 100 : 0; });
    return { rows, total, html: rows.map((r) => `<div class="bd"><span class="dot" style="background:${r.color}"></span><span class="bd-name">${esc(nameFn(r.k))}</span><span class="bd-bar"><i style="width:${r.pct.toFixed(1)}%;background:${r.color}"></i></span><b>${esc(ui.money(r.v))} · ${Math.round(r.pct)}%</b></div>`).join('') };
  }

  /* ===================== ANALYTICS ===================== */
  V.chart = {
    nav: 'chart', bar: false,
    render() {
      const s = S.get();
      const mk = st.month;
      const an = A.analyze(s, mk);
      const tab = st.tab;
      const net = an.income - an.spent;
      const head = `<header class="page-head"><div><h1>${esc(t('monthly_analytics'))}</h1></div>
        <div class="month-pick"><button class="icon-btn sm" data-act="prevMonth" aria-label="prev">${ui.icon('back', 16)}</button><span>${esc(ui.monthName(mk))}</span><button class="icon-btn sm" data-act="nextMonth" aria-label="next">${ui.icon('chev', 16)}</button></div></header>
        <div class="seg wide" data-seg="tab">${['plan', 'expenses', 'income'].map((k) => `<button type="button" class="${tab === k ? 'on' : ''}" data-act="setTab" data-k="${k}">${esc(t('tab_' + k))}</button>`).join('')}</div>
        <div class="row2"><div class="tile lime"><h3>${esc(t('monthly_income'))}</h3><div class="tile-num sm">${esc(ui.money(an.income, true))}</div></div>
          <div class="tile blue"><h3>${esc(t('net_saved'))}</h3><div class="tile-num sm">${esc(ui.money(net, true))}</div></div></div>`;

      if (tab === 'expenses' || tab === 'income') {
        const bd = tab === 'expenses' ? breakdown(an.byCat, ui.catName) : breakdown(an.incomeByCat, ui.incomeCatName);
        return `<div class="page">${head}<section class="card dark-card center">
          ${C.donut(bd.rows.map((r) => ({ value: r.v, color: r.color })), { top: ui.money(bd.total), sub: tab === 'expenses' ? t('total_spent') : t('total_income'), label: t('tab_' + tab) })}</section>
          <section class="card dark-card"><h3>${esc(t('category_breakdown'))}</h3>${bd.html || `<p class="empty">${esc(t('no_activity'))}</p>`}</section></div>`;
      }

      // plan vs real
      const planSlices = M.BUCKETS.map((k) => ({ value: M.PLAN[k], color: M.BUCKET_COLORS[k] }));
      const realSlices = M.BUCKETS.map((k) => ({ value: an.buckets[k].actual, color: M.BUCKET_COLORS[k] })).concat([{ value: an.free, color: M.BUCKET_COLORS.free }]);
      const used = an.base > 0 ? ((an.base - an.free) / an.base) * 100 : 0;
      const baseRow = `<div class="base-row"><span>${esc(t(an.baseSource === 'salary' ? 'based_on_salary' : 'based_on_income'))}: <b>${esc(ui.money(an.base))}</b></span><button class="link" data-act="salary">${esc(an.base > 0 ? t('edit') : t('set_salary'))}</button></div>`;
      const legend = M.BUCKETS.map((k) => {
        const b = an.buckets[k];
        const lowGood = k === 'needs' || k === 'fun';
        const ratio = b.planAmt > 0 ? (b.actual / b.planAmt) * 100 : 0;
        const bad = lowGood ? b.actualPct > b.plan : false;
        const sub = M.BUCKETS.indexOf(k) < 0 ? '' : ({ needs: t('hint_needs'), saving: '', emergency: '', charity: '', fun: '' }[k]);
        return `<div class="lg"><div class="lg-top"><span class="dot" style="background:${M.BUCKET_COLORS[k]}"></span><b>${esc(t('b_' + k))}</b><small>${esc(sub)}</small><span class="lg-pct">${Math.round(b.actualPct)}% / ${b.plan}%</span></div>
          <div class="meter thin ${bad ? 'over' : ''}"><i style="width:${U.clamp(ratio, 0, 100)}%;background:${bad ? '#ff5757' : M.BUCKET_COLORS[k]}"></i></div>
          <div class="lg-bot"><span>${esc(t('real'))}: ${esc(ui.money(b.actual))}</span><span>${esc(t('plan'))}: ${esc(ui.money(b.planAmt))}</span></div></div>`;
      }).join('');

      const col = LEVEL_COLOR[an.level];
      const suggestions = A.suggestions(an);
      const analyst = `<section class="card dark-card analyst ${an.level}">
        <div class="an-head"><div class="score" style="--c:${col}">${an.score == null ? '–' : an.score}</div>
          <div><small>${esc(t('ai_analyst'))}</small><h3 style="color:${col}">${esc(t('v_' + an.level))}</h3><p>${esc(t('vd_' + an.level))}</p></div></div>
        ${an.isCurrent && an.level !== 'unknown' ? `<p class="hint">${esc(t('month_in_progress'))}</p>` : ''}
        ${an.findings.length ? `<ul class="findings">${an.findings.map((f) => `<li class="${f.sev}"><span class="dot"></span>${esc(t('f_' + f.id, ui.fparams(f.p)))}</li>`).join('')}</ul>` : ''}
        ${suggestions.length ? `<h4>${ui.icon('sparkle', 16)} ${esc(t('how_to_improve'))}</h4><ol class="tips">${suggestions.map((f) => `<li>${esc(t('s_' + f.id, ui.fparams(f.p)))}</li>`).join('')}</ol>` : (an.level === 'healthy' ? `<p class="ok-line">${esc(t('keep_going'))}</p>` : '')}
      </section>`;

      return `<div class="page">${head}${baseRow}
        ${an.base > 0 ? `<section class="card dark-card"><h3>${esc(t('plan_vs_real'))}</h3>
          <div class="pies"><figure>${C.donut(planSlices, { top: '100%', sub: t('plan'), label: t('plan') })}<figcaption>${esc(t('plan'))} 50/20/15/10/5</figcaption></figure>
          <figure>${C.donut(realSlices, { top: Math.round(used) + '%', sub: t('real'), label: t('real') })}<figcaption>${esc(t('real'))}</figcaption></figure></div>
          <div class="legend-free"><span class="dot" style="background:${M.BUCKET_COLORS.free}"></span>${esc(t('unallocated'))}: ${esc(ui.money(an.free))}</div>
          <div class="lg-list">${legend}</div></section>` : `<section class="card dark-card center"><p class="empty">${esc(t('set_salary_hint'))}</p><button class="btn primary" data-act="salary">${esc(t('set_salary'))}</button></section>`}
        ${analyst}</div>`;
    },
    actions: {
      prevMonth() { st.month = U.addMonths(st.month, -1); root.Sugo.app.render(); },
      nextMonth() { st.month = U.addMonths(st.month, 1); root.Sugo.app.render(); },
      setTab(el) { st.tab = el.dataset.k; root.Sugo.app.render(); },
      salary() { F.salarySheet(); },
    },
  };

  /* ===================== SETTINGS ===================== */
  const download = (name, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyText = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy')); } catch (e) { reject(e); } finally { ta.remove(); }
    });
  };

  const runDiag = () => {
    st.report = root.Sugo.diag.run();
    const r = st.report;
    ui.toast(r.summary.fixed ? t('diag_fixed', { n: r.summary.fixed }) : r.summary.fail ? t('diag_fail') : t('diag_ok'));
    root.Sugo.app.render();
  };

  function reportHtml(r) {
    if (!r) return '';
    const icon = { pass: '✓', warn: '!', fail: '✕' };
    return `<div class="report"><p class="rep-sum"><b>${esc(t('diag_summary', { pass: r.summary.pass, warn: r.summary.warn, fail: r.summary.fail }))}</b></p>
      <ul>${r.checks.map((c) => `<li class="${c.status}"><i>${icon[c.status]}</i><span>${esc(c.label)}${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</span></li>`).join('')}</ul>
      ${r.fixes.length ? `<p class="rep-sum"><b>${esc(t('diag_fixes'))}</b></p><ul>${r.fixes.map((f) => `<li class="pass"><i>⚙</i><span>${esc(f.label)} ×${f.count}</span></li>`).join('')}</ul>` : ''}</div>`;
  }

  V.settings = {
    nav: 'settings', bar: false,
    render() {
      const s = S.get();
      const undo = S.getUndo();
      const lang = I.getLang();
      const presets = ['Rp.', '$', '€', '£', '¥', 'RM', 'S$'];
      const num = (n, k) => `<span class="num">${n}</span>`;
      return `<div class="page">
        <header class="page-head"><div><h1>${esc(t('settings'))}</h1><p>Sugo v${M.VERSION}</p></div></header>

        <section class="card dark-card set"><h3>${num(1)}${esc(t('language'))}</h3>
          <div class="seg wide"><button class="${lang === 'en' ? 'on' : ''}" data-act="setLang" data-k="en">English</button><button class="${lang === 'id' ? 'on' : ''}" data-act="setLang" data-k="id">Bahasa Indonesia</button></div></section>

        <section class="card dark-card set"><h3>${num(2)}${esc(t('profile'))}</h3><p class="muted">${esc(t('profile_hint'))}</p>
          <div class="two"><button class="btn ghost" data-act="export">${ui.icon('download', 16)} ${esc(t('save_profile'))}</button><button class="btn ghost" data-act="import">${ui.icon('upload', 16)} ${esc(t('load_profile'))}</button></div>
          <input type="file" accept="application/json,.json" hidden data-chg="importFile" id="import-file"></section>

        <section class="card dark-card set"><h3>${num(3)}${esc(t('reset'))}</h3><p class="muted">${esc(t('reset_hint'))}</p>
          <button class="btn danger block" data-act="reset">${ui.icon('trash', 16)} ${esc(t('reset_all'))}</button></section>

        <section class="card dark-card set"><h3>${num(4)}${esc(t('currency'))}</h3>
          <input class="inp" maxlength="8" value="${esc(s.settings.currency)}" data-chg="setCurrency" aria-label="${esc(t('currency'))}">
          <div class="chips scroll">${presets.map((p) => `<button class="chip${p === s.settings.currency ? ' on' : ''}" data-act="preset" data-k="${esc(p)}">${esc(p)}</button>`).join('')}</div></section>

        <section class="card dark-card set"><h3>${num(5)}${esc(t('diagnostics'))}</h3><p class="muted">${esc(t('diag_hint'))}</p>
          <button class="btn primary block" data-act="diag">${ui.icon('bug', 16)} ${esc(t('run_diagnostics'))}</button>${reportHtml(st.report)}</section>

        <section class="card dark-card set"><h3>${num(6)}${esc(t('bug_tools'))}</h3>
          <div class="two"><button class="btn ghost" data-act="copyReport">${ui.icon('copy', 16)} ${esc(t('copy_report'))}</button>
          <button class="btn ghost" data-act="undo"${undo ? '' : ' disabled'}>${ui.icon('undo', 16)} ${esc(t('undo_fix'))}</button></div>
          ${undo ? `<p class="muted">${esc(t('undo_info', { time: U.timeKey(undo.ts), n: (undo.applied || []).length }))}</p>` : `<p class="muted">${esc(t('undo_none'))}</p>`}</section>

        <section class="card dark-card set"><h3>${esc(t('salary_payday'))}</h3>
          <div class="base-row"><span>${esc(t('monthly_salary'))}: <b>${esc(s.settings.salary > 0 ? ui.money(s.settings.salary) : t('salary_not_set'))}</b></span></div>
          <div class="base-row"><span>${esc(t('payday'))}: <b>${esc(t('payday_day', { n: s.settings.payday }))}</b> · ${esc(t(s.settings.salaryAuto ? 'salary_auto' : 'salary_manual'))}</span></div>
          <button class="btn ghost block" data-act="salary">${ui.icon('edit', 16)} ${esc(t('salary_payday'))}</button></section>

        <section class="card dark-card set"><h3>${esc(t('categories'))}</h3><p class="muted">${esc(t('categories_hint'))}</p>
          <div class="pot-list">${s.categories.length ? s.categories.map((c) => `<button class="pot" data-act="editCat" data-id="${esc(c.id)}"><span class="ico" style="background:${c.kind === 'income' ? '#d4f545' : M.BUCKET_COLORS[c.bucket] || '#94c9dc'}">${ui.icon(c.kind === 'income' ? 'brief' : 'tag', 18)}</span><b>${esc(c.name)}</b><span>${esc(c.kind === 'income' ? t('income') : t('b_' + c.bucket))}${c.group ? ' · ' + esc(t('acc_' + c.group)) : ''}</span></button>`).join('') : `<p class="muted">${esc(t('no_custom_cats'))}</p>`}</div>
          <div class="two"><button class="btn ghost" data-act="addCat" data-k="expense">${esc(t('add_expense_cat'))}</button><button class="btn ghost" data-act="addCat" data-k="income">${esc(t('add_income_cat'))}</button></div></section>

        <section class="card dark-card set"><h3>${esc(t('budget'))}</h3>
          <label class="fld"><span>${esc(t('daily_limit'))}</span><input class="inp" inputmode="decimal" value="${esc(s.settings.dailyLimit)}" data-chg="setLimit"></label>
          <button class="btn ghost block" data-act="demo">${esc(t('load_demo'))}</button></section>
      </div>`;
    },
    actions: {
      setLang(el) { S.setSetting('lang', el.dataset.k); I.setLang(el.dataset.k); root.Sugo.app.render(); },
      export() {
        const s = S.get();
        download(`sugo-profile-${U.dayKey(Date.now())}.json`, JSON.stringify({ app: 'sugo', schema: M.SCHEMA, version: M.VERSION, exported: Date.now(), state: s }, null, 2));
        ui.toast(t('profile_saved'));
      },
      import() { const f = document.getElementById('import-file'); if (f) { f.value = ''; f.click(); } },
      reset() {
        ui.sheet({
          title: t('reset_all'), submit: t('delete_everything'), danger: true, submitDisabled: true,
          html: `<p class="muted">${esc(t('reset_warn'))}</p><label class="check"><input type="checkbox" name="agree"><span>${esc(t('reset_agree'))}</span></label>`,
          onMount(f) {
            const btn = f.querySelector('button[type=submit]');
            f.elements.agree.addEventListener('change', () => { btn.disabled = !f.elements.agree.checked; });
          },
          onSubmit(f) {
            if (!f.elements.agree.checked) return t('err_agree');
            const lang = S.get().settings.lang;
            const fresh = M.defaultState();
            fresh.settings.lang = lang;
            S.kv.del(S.KEYS.undo); S.clearErrors(); S.kv.del(S.KEYS.report);
            st.report = null;
            S.replace(fresh);
            ui.toast(t('reset_done'));
            setTimeout(() => F.welcomeSheet(), 0);
            return true;
          },
        });
      },
      preset(el) { S.setSetting('currency', el.dataset.k); },
      diag: runDiag,
      copyReport() {
        const r = st.report || root.Sugo.diag.run();
        st.report = r;
        copyText(root.Sugo.diag.text(r)).then(() => ui.toast(t('copied'))).catch(() => ui.toast(t('copy_failed')));
        root.Sugo.app.render();
      },
      undo() {
        const u = S.undoLast();
        if (u) { I.setLang(S.get().settings.lang); st.report = null; ui.toast(t('undone')); } else ui.toast(t('undo_none'));
      },
      salary() { F.salarySheet(); },
      addCat(el) { F.categorySheet(null, el.dataset.k); },
      editCat(el) { const c = S.get().categories.find((x) => x.id === el.dataset.id); if (c) F.categorySheet(c); },
      demo() {
        ui.confirm(t('load_demo'), t('demo_warn'), t('load_demo'), () => { S.pushUndo('demo', []); S.replace(M.demoState(Date.now())); I.setLang(S.get().settings.lang); ui.toast(t('saved')); }, false);
      },
    },
    changes: {
      setCurrency(el) {
        const v = el.value.trim().slice(0, 8);
        if (!v) { ui.toast(t('err_name')); root.Sugo.app.render(); return; }
        S.setSetting('currency', v);
      },
      setLimit(el) {
        const v = U.parseAmount(el.value);
        if (!(v >= 0)) { ui.toast(t('err_amount')); root.Sugo.app.render(); return; }
        S.setSetting('dailyLimit', U.round2(v));
      },
      importFile(el) {
        const file = el.files && el.files[0];
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) { ui.toast(t('err_import')); return; }
        const fr = new FileReader();
        fr.onerror = () => ui.toast(t('err_import'));
        fr.onload = () => {
          let data;
          try { data = JSON.parse(String(fr.result)); } catch (e) { ui.toast(t('err_import')); return; }
          const rawState = data && data.app === 'sugo' && data.state ? data.state : data && data.accounts ? data : null;
          if (!rawState) { ui.toast(t('err_import')); return; }
          const r = M.repair(rawState);
          ui.confirm(t('load_profile'), t('import_warn', { tx: r.state.tx.length, acc: r.state.accounts.length }), t('load_profile'), () => {
            S.pushUndo('import', []);
            S.replace(r.state); I.setLang(r.state.settings.lang); ui.toast(t('profile_loaded'));
          }, false);
        };
        fr.readAsText(file);
      },
    },
  };
})(window);
