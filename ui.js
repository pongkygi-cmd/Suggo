/* Sugo – UI helpers: icons, formatting, bottom sheets, toast, form fields. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const I = root.Sugo.i18n;
  const S = root.Sugo.store;
  const ui = {};

  ui.t = (k, p) => I.t(k, p);
  const t = ui.t;
  const esc = U.esc;

  /* ---- icons (24px stroke icons) ---- */
  const P = {
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v3"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-1z"/><circle cx="16.5" cy="14" r="1"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    down: '<path d="M5 9l7 7 7-7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowU: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    arrowD: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    cup: '<path d="M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 9h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2"/>',
    basket: '<path d="M4 9h16l-1.5 10h-13zM8 9l3-5M16 9l-3-5"/>',
    car: '<path d="M5 16v-5l2-5h10l2 5v5zM5 16v2M19 16v2M5 12h14"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z"/>',
    book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
    film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9 5v14M15 5v14M4 12h16"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M12 9v11M4 13h16M12 9c-3 0-4-4-1.5-4S12 9 12 9zM12 9c3 0 4-4 1.5-4S12 9 12 9z"/>',
    bag: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>',
    brief: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    piggy: '<path d="M5 12a7 6 0 0 1 14 0v3l-2 3h-3l-1-1h-3l-1 1H7l-2-3zM17 9l2-3"/><circle cx="15" cy="11" r=".6"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    cash: '<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    bug: '<path d="M9 8a3 3 0 0 1 6 0v8a3 3 0 0 1-6 0zM4 12h5M15 12h5M5 6l4 3M19 6l-4 3M5 19l4-3M19 19l-4-3"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 7.6C3.9 9.3 2 12 2 12s4 7 10 7c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  };
  ui.icon = (name, size) => `<svg class="ic" viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.tag}</svg>`;

  /* ---- formatting ---- */
  ui.locale = () => (I.getLang() === 'id' ? 'id-ID' : 'en-US');
  ui.num = (n) => new Intl.NumberFormat(ui.locale(), { maximumFractionDigits: 2 }).format(Math.abs(Number.isFinite(n) ? n : 0));
  ui.money = (n, signed) => {
    const cur = (S.get().settings.currency || '').trim();
    const sym = cur.length > 1 ? cur + ' ' : cur;
    const v = Number.isFinite(n) ? n : 0;
    const sign = v < 0 ? '-' : signed && v > 0 ? '+' : '';
    return sign + sym + ui.num(v);
  };
  /** Masked amount for the "hide balance" eye. */
  ui.masked = () => {
    const cur = (S.get().settings.currency || '').trim();
    return (cur.length > 1 ? cur + ' ' : cur) + '••••••';
  };
  ui.date = (key) => {
    if (!U.isDayKey(key)) return '';
    return new Intl.DateTimeFormat(ui.locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(key + 'T12:00:00'));
  };
  ui.dateLong = (key) => new Intl.DateTimeFormat(ui.locale(), { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(key + 'T12:00:00'));
  ui.monthName = (mk) => new Intl.DateTimeFormat(ui.locale(), { month: 'long', year: 'numeric' }).format(new Date(mk + '-15T12:00:00'));
  ui.weekday = (key) => new Intl.DateTimeFormat(ui.locale(), { weekday: 'short' }).format(new Date(key + 'T12:00:00'));
  ui.methodName = (id) => {
    const m = S.get().methods.find((x) => x.id === id);
    if (!m) return id || '';
    return m.builtin ? t('m_' + m.id) : m.name;
  };
  const customName = (id) => { const c = S.get().categories.find((x) => x.id === id); return c ? c.name : null; };
  ui.catName = (id) => customName(id) || t('cat_' + id);
  ui.incomeCatName = (id) => customName(id) || t('inc_' + id);
  ui.pct = (n) => Math.round(n) + '%';

  /** Format finding params: keys ending in "Amt" are money. */
  ui.fparams = (p) => {
    const o = {};
    Object.keys(p || {}).forEach((k) => { o[k] = /Amt$/.test(k) ? ui.money(p[k]) : p[k]; });
    return o;
  };

  /* ---- toast ---- */
  let toastTimer = null;
  ui.toast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  /* ---- form helpers ---- */
  ui.field = (label, input, cls) => `<label class="fld ${cls || ''}"><span>${esc(label)}</span>${input}</label>`;
  ui.options = (list, value) => list.map((o) => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  ui.seg = (name, list, value) => `<div class="seg" data-seg="${name}">${list.map((o) => `<button type="button" data-v="${esc(o.value)}" class="${o.value === value ? 'on' : ''}">${esc(o.label)}</button>`).join('')}</div><input type="hidden" name="${name}" value="${esc(value)}">`;
  ui.wireSeg = (form, name, cb) => {
    const seg = form.querySelector(`[data-seg="${name}"]`);
    const hid = form.querySelector(`input[name="${name}"]`);
    if (!seg || !hid) return;
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      hid.value = b.dataset.v;
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      cb && cb(b.dataset.v);
    });
  };
  ui.accountOptions = (selected, withNone) => {
    const s = S.get();
    const list = s.accounts.map((a) => ({ value: a.id, label: a.name }));
    if (withNone) list.unshift({ value: '', label: t('none') });
    return ui.options(list, selected || '');
  };

  /* ---- bottom sheet ---- */
  ui.sheet = function (opt) {
    const rootEl = document.getElementById('sheet-root');
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opt.title)}">
      <div class="grab"></div>
      <div class="sheet-head"><h3>${esc(opt.title)}</h3><button type="button" class="icon-btn" data-close aria-label="${esc(t('close'))}">${ui.icon('x', 18)}</button></div>
      <form novalidate>${opt.html || ''}<p class="err" role="alert" hidden></p>
      ${opt.submit ? `<button class="btn ${opt.danger ? 'danger' : 'primary'} block" type="submit"${opt.submitDisabled ? ' disabled' : ''}>${esc(opt.submit)}</button>` : ''}</form></div>`;
    rootEl.appendChild(wrap);
    const form = wrap.querySelector('form');
    const err = wrap.querySelector('.err');
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let r;
      try { r = opt.onSubmit ? opt.onSubmit(form, close) : true; } catch (ex) { S.logError(ex, 'sheet:' + opt.title); r = t('err_generic'); }
      if (typeof r === 'string') { err.textContent = r; err.hidden = false; } else if (r !== false) close();
    });
    form.querySelectorAll('[data-seg]').forEach((seg) => ui.wireSeg(form, seg.dataset.seg));
    if (opt.onMount) { try { opt.onMount(form, close, wrap); } catch (ex) { S.logError(ex, 'sheet-mount:' + opt.title); } }
    const first = form.querySelector('input:not([type=hidden]):not([type=file]), select');
    if (first && !opt.noFocus) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }, 50);
    return { close, form, wrap };
  };

  /** Small one-field prompt sheet. */
  ui.prompt = (title, label, onOk, value, submit) => ui.sheet({
    title, submit: submit || t('save'),
    html: ui.field(label, `<input name="v" maxlength="30" autocomplete="off" value="${esc(value || '')}">`),
    onSubmit: (f) => { const v = f.v.value.trim(); if (!v) return t('err_name'); onOk(v); return true; },
  });

  ui.confirm = (title, text, okLabel, onOk, danger) => ui.sheet({
    title, submit: okLabel, danger: danger !== false,
    html: `<p class="muted">${esc(text)}</p>`,
    onSubmit: () => { onOk(); return true; },
  });

  root.Sugo.ui = ui;
})(window);
