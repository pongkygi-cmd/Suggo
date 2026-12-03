/* Sugo – all the input forms (bottom sheets). */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const S = root.Sugo.store;
  const ui = root.Sugo.ui;
  const t = ui.t;
  const esc = U.esc;
  const F = {};

  const amountField = (value, label) => ui.field(label || t('amount'), `<input name="amount" class="big" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(value == null ? '' : value)}">`);
  const dateTimeFields = (ts) => `<div class="two">${ui.field(t('date'), `<input type="date" name="date" value="${U.dayKey(ts)}">`)}${ui.field(t('time'), `<input type="time" name="time" value="${U.timeKey(ts)}">`)}</div>`;
  const readTs = (e) => U.tsFrom(e.date.value || U.dayKey(Date.now()), e.time ? e.time.value || '12:00' : '12:00');
  const delButton = (label) => `<button type="button" class="btn ghost danger block" data-del>${esc(label || t('delete'))}</button>`;

  /* ---------- income / expense ---------- */
  F.txSheet = function (tx, preset) {
    const s = S.get();
    const edit = !!tx;
    const cur = tx || Object.assign({ kind: 'expense', amount: '', cat: 'food', note: '', method: 'cash', account: s.accounts[0].id, ts: Date.now() }, preset || {});
    ui.sheet({
      title: edit ? t('edit_tx') : t('add_tx'),
      submit: t('save'),
      html: `${ui.seg('kind', [{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }], cur.kind)}
        ${amountField(cur.amount)}
        ${ui.field(t('category'), '<select name="cat"></select>')}
        ${ui.field(t('note'), `<input name="note" maxlength="60" autocomplete="off" value="${esc(cur.note)}">`)}
        <div class="fld"><span>${esc(t('method'))}</span><div class="chips" data-methods></div><input type="hidden" name="method" value="${esc(cur.method)}"></div>
        ${ui.field(t('account'), `<select name="account">${ui.accountOptions(cur.account)}</select>`)}
        ${dateTimeFields(cur.ts)}
        ${edit ? delButton() : ''}`,
      onMount(f, close) {
        const e = f.elements;
        let lastCat = cur.cat;
        const fillCats = (kind, sel) => { e.cat.innerHTML = F.catOptionsHtml(kind, sel); if (e.cat.value !== sel) e.cat.selectedIndex = 0; lastCat = e.cat.value; };
        e.cat.addEventListener('change', () => {
          if (e.cat.value !== '__new') { lastCat = e.cat.value; return; }
          e.cat.value = lastCat;
          F.categorySheet(null, e.kind.value, (c) => fillCats(e.kind.value, c.id));
        });
        const fillMethods = () => {
          const box = f.querySelector('[data-methods]');
          const val = e.method.value;
          box.innerHTML = S.get().methods.map((m) => `<button type="button" class="chip${m.id === val ? ' on' : ''}" data-m="${esc(m.id)}">${esc(ui.methodName(m.id))}</button>`).join('') +
            `<button type="button" class="chip add" data-addm>+ ${esc(t('add_method'))}</button>`;
        };
        fillCats(cur.kind, cur.cat); fillMethods();
        ui.wireSeg(f, 'kind', (k) => fillCats(k));
        f.querySelector('[data-methods]').addEventListener('click', (ev) => {
          const b = ev.target.closest('button');
          if (!b) return;
          if (b.hasAttribute('data-addm')) {
            ui.prompt(t('add_method'), t('method_name'), (name) => { const m = S.addMethod(name); e.method.value = m.id; fillMethods(); });
          } else { e.method.value = b.dataset.m; fillMethods(); }
        });
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteTx(tx.id); close(); ui.toast(t('deleted')); }));
      },
      onSubmit(f) {
        const e = f.elements;
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        const ts = readTs(e);
        if (!Number.isFinite(ts)) return t('err_date');
        const data = { kind: e.kind.value, amount: U.round2(amount), cat: e.cat.value, note: e.note.value.trim(), method: e.method.value, account: e.account.value, ts };
        if (edit) S.updateTx(tx.id, data); else S.addTx(data);
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  /* ---------- categories (built-in + user-created, grouped by Bank / E-wallet / Cash) ---------- */
  F.catOptionsHtml = function (kind, sel) {
    const s = S.get();
    const items = kind === 'expense'
      ? M.CATEGORIES.map((c) => ({ id: c.id, label: ui.catName(c.id), group: c.group || '' }))
      : M.INCOME_CATS.map((c) => ({ id: c, label: ui.incomeCatName(c), group: M.INCOME_GROUP[c] || '' }));
    s.categories.filter((c) => c.kind === kind).forEach((c) => items.push({ id: c.id, label: c.name, group: c.group || '' }));
    let html = '';
    [''].concat(M.CATEGORY_GROUPS).forEach((g) => {
      const list = items.filter((i) => i.group === g);
      if (!list.length) return;
      const opts = list.map((i) => `<option value="${esc(i.id)}"${i.id === sel ? ' selected' : ''}>${esc(i.label)}</option>`).join('');
      html += g ? `<optgroup label="${esc(t('acc_' + g))}">${opts}</optgroup>` : opts;
    });
    return html + `<option value="__new">${esc(t('new_category'))}</option>`;
  };

  F.categorySheet = function (cat, kind, onDone) {
    const edit = !!cat;
    const k = edit ? cat.kind : kind;
    ui.sheet({
      title: edit ? t('edit_category') : t('add_category') + ' · ' + t(k === 'expense' ? 'expense' : 'income'),
      submit: t('save'),
      html: `${ui.field(t('name'), `<input name="name" maxlength="24" autocomplete="off" value="${esc(edit ? cat.name : '')}">`)}
        ${k === 'expense' ? `<div class="fld"><span>${esc(t('counts_as'))}</span>${ui.seg('bucket', M.CUSTOM_BUCKETS.map((b) => ({ value: b, label: t('b_' + b) })), edit ? cat.bucket : 'needs')}</div>` : ''}
        <div class="fld"><span>${esc(t('group'))}</span>${ui.seg('group', [{ value: '', label: t('no_group') }].concat(M.CATEGORY_GROUPS.map((g) => ({ value: g, label: t('acc_' + g) }))), edit ? cat.group : '')}</div>
        ${edit ? delButton() : ''}`,
      onMount(f, close) {
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => ui.confirm(t('delete'), t('confirm_delete_cat'), t('delete'), () => { S.deleteCategory(cat.id); close(); ui.toast(t('deleted')); }));
      },
      onSubmit(f) {
        const e = f.elements;
        const name = e.name.value.trim();
        if (!name) return t('err_name');
        const dup = S.get().categories.some((c) => c.kind === k && c.id !== (cat && cat.id) && c.name.toLowerCase() === name.toLowerCase());
        if (dup) return t('err_cat_exists');
        const data = { name, kind: k, bucket: k === 'expense' ? e.bucket.value : '', group: e.group.value };
        if (edit) S.updateCategory(cat.id, data);
        else { const c = S.addCategory(data); if (onDone) onDone(c); }
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  /* ---------- transfer between own accounts ---------- */
  F.transferSheet = function (tx) {
    const s = S.get();
    if (s.accounts.length < 2) { ui.toast(t('err_two_accounts')); return; }
    const edit = !!tx;
    const cur = tx || { account: s.accounts[0].id, to: s.accounts[1].id, amount: '', note: '', ts: Date.now() };
    ui.sheet({
      title: edit ? t('edit_transfer') : t('transfer'),
      submit: t('save'),
      html: `${ui.field(t('from'), `<select name="from">${ui.accountOptions(cur.account)}</select>`)}
        ${ui.field(t('to'), `<select name="to">${ui.accountOptions(cur.to)}</select>`)}
        ${amountField(cur.amount)}
        ${ui.field(t('note'), `<input name="note" maxlength="60" autocomplete="off" value="${esc(cur.note)}">`)}
        ${dateTimeFields(cur.ts)}${edit ? delButton() : ''}`,
      onMount(f, close) {
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteTx(tx.id); close(); ui.toast(t('deleted')); }));
      },
      onSubmit(f) {
        const e = f.elements;
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        if (e.from.value === e.to.value) return t('err_same_account');
        const ts = readTs(e);
        if (!Number.isFinite(ts)) return t('err_date');
        if (edit) S.updateTx(tx.id, { account: e.from.value, to: e.to.value, amount: U.round2(amount), note: e.note.value.trim(), ts });
        else S.addTransfer(e.from.value, e.to.value, U.round2(amount), ts, e.note.value.trim());
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  /* ---------- balance accounts (banks, e-wallets, cash) ---------- */
  F.accountSheet = function (acc) {
    const s = S.get();
    const edit = !!acc;
    const cur = acc || { name: '', type: 'bank' };
    const bal = edit ? M.accountBalance(s, acc.id) : '';
    ui.sheet({
      title: edit ? t('edit_account') : t('add_account'),
      submit: t('save'),
      html: `${ui.field(t('name'), `<input name="name" maxlength="30" autocomplete="off" placeholder="BCA, Gopay, Cash…" value="${esc(cur.name)}">`)}
        ${ui.seg('type', M.ACCOUNT_TYPES.map((x) => ({ value: x, label: t('acc_' + x) })), cur.type)}
        ${amountField(bal, t('balance'))}${edit ? delButton() : ''}`,
      onMount(f, close) {
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => {
          if (S.accountInUse(acc.id) || S.get().accounts.length <= 1) { ui.toast(t('err_account_in_use')); return; }
          ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteAccount(acc.id); close(); ui.toast(t('deleted')); });
        });
      },
      onSubmit(f) {
        const e = f.elements;
        const name = e.name.value.trim();
        if (!name) return t('err_name');
        const raw = e.amount.value.trim();
        const balance = raw === '' ? 0 : U.parseAmount(raw);
        if (!Number.isFinite(balance)) return t('err_amount');
        if (edit) S.updateAccount(acc.id, name, e.type.value, U.round2(balance));
        else S.addAccount(name, e.type.value, U.round2(balance));
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  /* ---------- debts / pay later / KPR / credit / requests ---------- */
  F.debtSheet = function (debt, preset) {
    const edit = !!debt;
    const cur = debt || Object.assign({ name: '', type: 'hutang', dir: 'owe', amount: '', due: '', note: '' }, preset || {});
    ui.sheet({
      title: edit ? t('edit_debt') : cur.dir === 'owed' ? t('request') : t('add_debt'),
      submit: t('save'),
      html: `${ui.seg('dir', [{ value: 'owe', label: t('dir_owe') }, { value: 'owed', label: t('dir_owed') }], cur.dir)}
        ${ui.field(t('type'), `<select name="type">${ui.options(M.DEBT_TYPES.map((x) => ({ value: x, label: t('debt_' + x) })), cur.type)}</select>`)}
        ${ui.field(t('name'), `<input name="name" maxlength="40" autocomplete="off" value="${esc(cur.name)}">`)}
        ${amountField(cur.amount, t('amount_total'))}
        ${ui.field(t('due_date'), `<input type="date" name="due" value="${esc(cur.due || '')}">`)}
        ${ui.field(t('note'), `<input name="note" maxlength="80" autocomplete="off" value="${esc(cur.note || '')}">`)}
        ${edit ? delButton() : ''}`,
      onMount(f, close) {
        ui.wireSeg(f, 'dir');
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteDebt(debt.id); close(); ui.toast(t('deleted')); }));
      },
      onSubmit(f) {
        const e = f.elements;
        const name = e.name.value.trim();
        if (!name) return t('err_name');
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        const due = e.due.value || '';
        if (due && !U.isDayKey(due)) return t('err_date');
        const data = { dir: e.dir.value, type: e.type.value, name, amount: U.round2(amount), due, note: e.note.value.trim() };
        if (edit) S.updateDebt(debt.id, data); else S.addDebt(data);
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  F.paySheet = function (debt) {
    const rem = M.debtRemaining(debt);
    const owed = debt.dir === 'owed';
    ui.sheet({
      title: owed ? t('receive') : t('pay'),
      submit: owed ? t('receive') : t('pay'),
      html: `<p class="muted">${esc(debt.name)} · ${esc(t('remaining'))}: <b>${esc(ui.money(rem))}</b></p>
        ${amountField(rem)}
        ${ui.field(owed ? t('to') : t('from'), `<select name="account">${ui.accountOptions('', true)}</select>`)}
        <div class="fld"><span>${esc(t('date'))}</span><input type="date" name="date" value="${U.dayKey(Date.now())}"></div>`,
      onSubmit(f) {
        const e = f.elements;
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        if (amount > rem + 0.005) return t('err_overpay');
        const ts = U.tsFrom(e.date.value || U.dayKey(Date.now()), U.timeKey(Date.now()));
        if (!Number.isFinite(ts)) return t('err_date');
        S.payDebt(debt.id, U.round2(amount), e.account.value || null, ts);
        ui.toast(U.round2(amount) >= rem - 0.005 ? t('paid_off') : t('saved'));
        return true;
      },
    });
  };

  /* ---------- savings ---------- */
  F.savingSheet = function (preset) {
    const s = S.get();
    const cur = Object.assign({ dir: 'dep', pot: s.pots[0].id, bucket: 'saving', account: '' }, preset || {});
    ui.sheet({
      title: t('add_saving'),
      submit: t('save'),
      html: `${ui.seg('dir', [{ value: 'dep', label: t('deposit') }, { value: 'wd', label: t('withdraw') }], cur.dir)}
        ${amountField('')}
        <div class="fld"><span>${esc(t('saving_method'))}</span><div class="chips" data-pots></div><input type="hidden" name="pot" value="${esc(cur.pot)}"></div>
        <div class="fld"><span>${esc(t('goal'))}</span>${ui.seg('bucket', [{ value: 'saving', label: t('b_saving') }, { value: 'emergency', label: t('b_emergency') }], cur.bucket)}</div>
        ${ui.field(t('from_account_optional'), `<select name="account">${ui.accountOptions(cur.account, true)}</select>`)}
        ${ui.field(t('note'), '<input name="note" maxlength="60" autocomplete="off">')}
        ${dateTimeFields(Date.now())}`,
      onMount(f) {
        const e = f.elements;
        ui.wireSeg(f, 'dir'); ui.wireSeg(f, 'bucket');
        const fill = () => {
          const box = f.querySelector('[data-pots]');
          const val = e.pot.value;
          box.innerHTML = S.get().pots.map((p) => `<button type="button" class="chip${p.id === val ? ' on' : ''}" data-p="${esc(p.id)}">${esc(p.name)}</button>`).join('') + `<button type="button" class="chip add" data-addp>+ ${esc(t('add_method'))}</button>`;
        };
        fill();
        f.querySelector('[data-pots]').addEventListener('click', (ev) => {
          const b = ev.target.closest('button');
          if (!b) return;
          if (b.hasAttribute('data-addp')) ui.prompt(t('add_method'), t('method_name'), (name) => { const p = S.addPot(name); e.pot.value = p.id; fill(); });
          else { e.pot.value = b.dataset.p; fill(); }
        });
      },
      onSubmit(f) {
        const e = f.elements;
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        const ts = readTs(e);
        if (!Number.isFinite(ts)) return t('err_date');
        const wd = e.dir.value === 'wd';
        if (wd && amount > M.potBalance(S.get(), e.pot.value) + 0.005) return t('err_insufficient');
        S.addSaving({ pot: e.pot.value, amount: U.round2(wd ? -amount : amount), bucket: e.bucket.value, account: e.account.value || null, note: e.note.value.trim(), ts });
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  F.potSheet = function (pot) {
    ui.sheet({
      title: t('edit_pot'), submit: t('save'),
      html: `${ui.field(t('name'), `<input name="name" maxlength="30" autocomplete="off" value="${esc(pot.name)}">`)}${delButton()}`,
      onMount(f, close) {
        f.querySelector('[data-del]').addEventListener('click', () => {
          if (!S.deletePot(pot.id)) { ui.toast(t('err_pot_in_use')); return; }
          close(); ui.toast(t('deleted'));
        });
      },
      onSubmit(f) { const n = f.elements.name.value.trim(); if (!n) return t('err_name'); S.renamePot(pot.id, n); return true; },
    });
  };

  /* ---------- wish list ---------- */
  F.readImage = (file) => new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('type'));
    const fr = new FileReader();
    fr.onerror = () => reject(fr.error || new Error('read'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode'));
      img.onload = () => {
        const k = Math.min(1, 640 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  F.wishSheet = function (wish) {
    const edit = !!wish;
    const cur = wish || { name: '', target: '', note: '', image: '' };
    let image = cur.image || '';
    ui.sheet({
      title: edit ? t('edit_wish') : t('add_wish'),
      submit: t('save'),
      html: `<div class="img-pick" data-preview>${image ? `<img alt="" src="${esc(image)}">` : `<span>${ui.icon('image', 28)}<em>${esc(t('add_photo'))}</em></span>`}</div>
        <input type="file" accept="image/*" hidden data-file>
        <div class="two"><button type="button" class="btn ghost" data-pick>${esc(t('choose_photo'))}</button><button type="button" class="btn ghost" data-clear${image ? '' : ' hidden'}>${esc(t('remove_photo'))}</button></div>
        ${ui.field(t('name'), `<input name="name" maxlength="40" autocomplete="off" value="${esc(cur.name)}">`)}
        ${amountField(cur.target || '', t('target'))}
        ${ui.field(t('note_where'), `<input name="note" maxlength="60" autocomplete="off" value="${esc(cur.note || '')}">`)}
        ${edit ? delButton() : ''}`,
      onMount(f, close) {
        const prev = f.querySelector('[data-preview]');
        const file = f.querySelector('[data-file]');
        const clear = f.querySelector('[data-clear]');
        const paint = () => {
          prev.innerHTML = image ? `<img alt="" src="${esc(image)}">` : `<span>${ui.icon('image', 28)}<em>${esc(t('add_photo'))}</em></span>`;
          clear.hidden = !image;
        };
        const pick = () => file.click();
        prev.addEventListener('click', pick);
        f.querySelector('[data-pick]').addEventListener('click', pick);
        clear.addEventListener('click', () => { image = ''; paint(); });
        file.addEventListener('change', () => {
          const fl = file.files && file.files[0];
          if (!fl) return;
          F.readImage(fl).then((d) => { image = d; paint(); }).catch(() => ui.toast(t('err_image')));
        });
        const del = f.querySelector('[data-del]');
        if (del) del.addEventListener('click', () => ui.confirm(t('delete'), t('confirm_delete'), t('delete'), () => { S.deleteWish(wish.id); close(); ui.toast(t('deleted')); }));
      },
      onSubmit(f) {
        const e = f.elements;
        const name = e.name.value.trim();
        if (!name) return t('err_name');
        const target = U.parseAmount(e.amount.value);
        if (!(target > 0)) return t('err_amount');
        const data = { name, target: U.round2(target), note: e.note.value.trim(), image };
        if (edit) S.updateWish(wish.id, data); else S.addWish(data);
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  F.wishContributeSheet = function (w) {
    const rem = Math.max(0, w.target - M.wishSaved(w));
    ui.sheet({
      title: w.name, submit: t('add_to_wish'),
      html: `<p class="muted">${esc(ui.money(M.wishSaved(w)))} / ${esc(ui.money(w.target))} (${M.wishPct(w)}%)</p>
        ${amountField(rem || '')}
        ${ui.field(t('from_account_optional'), `<select name="account">${ui.accountOptions('', true)}</select>`)}
        <button type="button" class="btn ghost block" data-edit>${esc(t('edit_wish'))}</button>`,
      onMount(f, close) { f.querySelector('[data-edit]').addEventListener('click', () => { close(); F.wishSheet(w); }); },
      onSubmit(f) {
        const e = f.elements;
        const amount = U.parseAmount(e.amount.value);
        if (!(amount > 0)) return t('err_amount');
        S.addWishContribution(w.id, U.round2(amount), e.account.value || null, Date.now());
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  /* ---------- salary & payday + first-run ---------- */
  F.salarySheet = function () {
    const s = S.get();
    const st = s.settings;
    ui.sheet({
      title: t('salary_payday'), submit: t('save'),
      html: `<p class="muted">${esc(t('salary_hint'))}</p>
        ${amountField(st.salary || '', t('monthly_salary'))}
        ${ui.field(t('payday'), `<input name="payday" type="number" inputmode="numeric" min="1" max="31" step="1" value="${esc(st.payday)}">`)}
        <div class="fld"><span>${esc(t('salary_mode'))}</span>${ui.seg('mode', [{ value: 'manual', label: t('salary_manual') }, { value: 'auto', label: t('salary_auto') }], st.salaryAuto ? 'auto' : 'manual')}</div>
        <p class="muted" data-autohint ${st.salaryAuto ? '' : 'hidden'}>${esc(t('salary_auto_hint'))}</p>
        ${ui.field(t('salary_account'), `<select name="account">${ui.accountOptions(st.salaryAccount || s.accounts[0].id)}</select>`)}
        <button type="button" class="btn ghost block" data-addnow>${esc(t('salary_add_now'))}</button>`,
      onMount(f, close) {
        const e = f.elements;
        ui.wireSeg(f, 'mode', (m) => { f.querySelector('[data-autohint]').hidden = m !== 'auto'; });
        f.querySelector('[data-addnow]').addEventListener('click', () => {
          const amount = U.parseAmount(e.amount.value);
          if (!(amount > 0)) { f.querySelector('.err').textContent = t('err_amount'); f.querySelector('.err').hidden = false; return; }
          const mk = U.monthKey(Date.now());
          if (S.get().tx.some((x) => x.auto === 'salary-' + mk)) { ui.toast(t('salary_exists')); return; }
          S.addTx({ kind: 'income', amount: U.round2(amount), cat: 'salary', note: '', method: 'transfer', account: e.account.value, ts: Date.now(), auto: 'salary-' + mk });
          ui.toast(t('salary_added', { amount: ui.money(amount) }));
          close();
        });
      },
      onSubmit(f) {
        const e = f.elements;
        const raw = e.amount.value.trim();
        const salary = raw === '' ? 0 : U.parseAmount(raw);
        if (!(salary >= 0)) return t('err_amount');
        const payday = Math.round(Number(e.payday.value));
        const auto = e.mode.value === 'auto';
        if (!(payday >= 1 && payday <= 31)) return t('err_payday');
        if (auto && !(salary > 0)) return t('err_amount');
        S.setSalaryConfig({ salary: U.round2(salary), payday, auto, account: e.account.value });
        ui.toast(t('saved'));
        return true;
      },
    });
  };

  F.welcomeSheet = function () {
    return ui.sheet({
      title: t('welcome_title'), submit: t('start_fresh'),
      html: `<p class="muted">${esc(t('welcome_text'))}</p>
        ${ui.seg('lang', [{ value: 'en', label: 'English' }, { value: 'id', label: 'Bahasa Indonesia' }], S.get().settings.lang)}
        <button type="button" class="btn ghost block" data-demo>${esc(t('load_demo'))}</button>`,
      onMount(f, close) {
        ui.wireSeg(f, 'lang', (l) => { S.setSetting('lang', l); root.Sugo.i18n.setLang(l); });
        f.querySelector('[data-demo]').addEventListener('click', () => { S.replace(M.demoState(Date.now())); root.Sugo.i18n.setLang(S.get().settings.lang); close(); });
      },
      onSubmit() { S.commit((s) => { s.settings.onboarded = true; }); return true; },
    });
  };

  root.Sugo.flows = F;
})(window);
