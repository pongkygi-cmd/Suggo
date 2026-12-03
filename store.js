/* Sugo – persistence, actions, undo snapshots and runtime error log. */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const M = root.Sugo.model;
  const S = {};

  const KEYS = { state: 'sugo.state.v1', undo: 'sugo.undo.v1', errors: 'sugo.errors.v1', report: 'sugo.report.v1' };
  S.KEYS = KEYS;

  /* storage with in-memory fallback (private mode / blocked storage) */
  const mem = {};
  let storageOk = true;
  const kv = {
    get(k) { try { const v = root.localStorage.getItem(k); return v; } catch (e) { storageOk = false; return mem[k] == null ? null : mem[k]; } },
    set(k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { storageOk = false; mem[k] = v; return false; } },
    del(k) { try { root.localStorage.removeItem(k); } catch (e) { storageOk = false; } delete mem[k]; },
  };
  S.kv = kv;
  S.storageOk = () => storageOk;

  let state = M.defaultState();
  const subs = new Set();
  let lastSaveOk = true;

  S.get = () => state;
  S.subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
  const emit = () => subs.forEach((fn) => { try { fn(state); } catch (e) { S.logError(e); } });

  S.save = () => {
    lastSaveOk = kv.set(KEYS.state, JSON.stringify(state));
    return lastSaveOk;
  };
  S.lastSaveOk = () => lastSaveOk;

  S.load = () => {
    try {
      const raw = kv.get(KEYS.state);
      if (raw) {
        const r = M.repair(JSON.parse(raw));
        state = r.state;
        if (r.applied.length) S.save();
        return r;
      }
    } catch (e) { S.logError(e); }
    state = M.defaultState();
    return { state, applied: [] };
  };

  const commit = (fn) => { const r = fn(state); S.save(); emit(); return r; };
  S.commit = commit;

  S.replace = (next) => { state = next; S.save(); emit(); };

  /* ---- error log ---- */
  S.errors = () => { try { return JSON.parse(kv.get(KEYS.errors) || '[]'); } catch (e) { return []; } };
  S.clearErrors = () => kv.del(KEYS.errors);
  S.logError = (e, src) => {
    try {
      const list = S.errors();
      list.push({ ts: Date.now(), msg: String((e && e.message) || e).slice(0, 200), src: String(src || (e && e.stack && e.stack.split('\n')[1]) || '').slice(0, 160) });
      kv.set(KEYS.errors, JSON.stringify(list.slice(-20)));
    } catch (_) { /* nothing more we can do */ }
  };

  /* ---- undo snapshot (used by the diagnostics agent, import and reset) ---- */
  S.pushUndo = (reason, applied) => {
    kv.set(KEYS.undo, JSON.stringify({ ts: Date.now(), reason, applied: applied || [], snapshot: JSON.stringify(state) }));
  };
  S.getUndo = () => { try { const u = JSON.parse(kv.get(KEYS.undo) || 'null'); return u && u.snapshot ? u : null; } catch (e) { return null; } };
  S.undoLast = () => {
    const u = S.getUndo();
    if (!u) return false;
    // Restore exactly what was there before the fix. If the snapshot is too broken to render, fall back to a repaired copy.
    const raw = JSON.parse(u.snapshot);
    const shaped = raw && raw.settings && ['accounts', 'methods', 'tx', 'pots', 'savingEntries', 'wishes', 'debts'].every((k) => Array.isArray(raw[k]));
    state = shaped ? raw : M.repair(raw).state;
    kv.del(KEYS.undo);
    S.save(); emit();
    return u;
  };

  /* ---- actions: transactions ---- */
  S.addTx = (t) => commit((s) => { const x = Object.assign({ id: U.uid('tx') }, t); s.tx.push(x); return x; });
  S.updateTx = (id, patch) => commit((s) => { const t = s.tx.find((x) => x.id === id); if (t) Object.assign(t, patch); });
  S.deleteTx = (id) => commit((s) => { s.tx = s.tx.filter((x) => x.id !== id); });
  S.addTransfer = (from, to, amount, ts, note) => commit((s) => { s.tx.push({ id: U.uid('tx'), kind: 'transfer', amount, account: from, to, ts, note: note || '' }); });

  /* accounts */
  S.addAccount = (name, type, balance) => commit((s) => { const a = { id: U.uid('acc'), name, type, opening: balance || 0 }; s.accounts.push(a); return a; });
  S.updateAccount = (id, name, type, targetBalance) => commit((s) => {
    const a = s.accounts.find((x) => x.id === id);
    if (!a) return;
    a.name = name; a.type = type;
    if (U.isNum(targetBalance)) { a.opening = 0; a.opening = U.round2(targetBalance - M.accountBalance(s, id)); }
  });
  S.accountInUse = (id) => {
    const s = state;
    return s.tx.some((t) => t.account === id || t.to === id) || s.savingEntries.some((e) => e.account === id) ||
      s.wishes.some((w) => w.contribs.some((p) => p.account === id)) || s.debts.some((d) => d.payments.some((p) => p.account === id));
  };
  S.deleteAccount = (id) => {
    if (state.accounts.length <= 1 || S.accountInUse(id)) return false;
    commit((s) => { s.accounts = s.accounts.filter((a) => a.id !== id); });
    return true;
  };
  S.addMethod = (name) => commit((s) => { const m = { id: U.uid('m'), name, builtin: false }; s.methods.push(m); return m; });

  /* savings */
  S.addPot = (name) => commit((s) => { const p = { id: U.uid('pot'), name }; s.pots.push(p); return p; });
  S.renamePot = (id, name) => commit((s) => { const p = s.pots.find((x) => x.id === id); if (p) p.name = name; });
  S.deletePot = (id) => {
    if (state.pots.length <= 1 || state.savingEntries.some((e) => e.pot === id)) return false;
    commit((s) => { s.pots = s.pots.filter((p) => p.id !== id); });
    return true;
  };
  S.addSaving = (e) => commit((s) => { s.savingEntries.push(Object.assign({ id: U.uid('sv') }, e)); });
  S.deleteSaving = (id) => commit((s) => { s.savingEntries = s.savingEntries.filter((e) => e.id !== id); });

  /* wishes */
  S.addWish = (w) => commit((s) => { s.wishes.push(Object.assign({ id: U.uid('wish'), contribs: [], note: '', image: '' }, w)); });
  S.updateWish = (id, patch) => commit((s) => { const w = s.wishes.find((x) => x.id === id); if (w) Object.assign(w, patch); });
  S.deleteWish = (id) => commit((s) => { s.wishes = s.wishes.filter((w) => w.id !== id); });
  S.addWishContribution = (id, amount, account, ts) => commit((s) => { const w = s.wishes.find((x) => x.id === id); if (w) w.contribs.push({ id: U.uid('pay'), amount, account: account || null, ts }); });

  /* debts */
  S.addDebt = (d) => commit((s) => { s.debts.push(Object.assign({ id: U.uid('debt'), payments: [], created: Date.now(), note: '', due: '' }, d)); });
  S.updateDebt = (id, patch) => commit((s) => { const d = s.debts.find((x) => x.id === id); if (d) Object.assign(d, patch); });
  S.deleteDebt = (id) => commit((s) => { s.debts = s.debts.filter((d) => d.id !== id); });
  S.payDebt = (id, amount, account, ts) => commit((s) => { const d = s.debts.find((x) => x.id === id); if (d) d.payments.push({ id: U.uid('pay'), amount, account: account || null, ts }); });

  /* categories (user-created) */
  S.addCategory = (c) => commit((s) => { const cat = { id: U.uid('c'), name: c.name, kind: c.kind, bucket: c.kind === 'expense' ? c.bucket || 'needs' : '', group: c.group || '' }; s.categories.push(cat); return cat; });
  S.updateCategory = (id, patch) => commit((s) => { const c = s.categories.find((x) => x.id === id); if (c) Object.assign(c, patch); });
  S.deleteCategory = (id) => commit((s) => { s.tx.forEach((t) => { if (t.cat === id) t.cat = 'other'; }); s.categories = s.categories.filter((c) => c.id !== id); });

  /* salary & payday */
  S.setSalaryConfig = (cfg) => commit((s) => {
    const st = s.settings;
    const wasAuto = st.salaryAuto;
    st.salary = cfg.salary; st.payday = cfg.payday; st.salaryAccount = cfg.account || ''; st.salaryAuto = !!cfg.auto;
    if (st.salaryAuto && (!wasAuto || !st.salaryLast)) {
      // starting now: this month counts as handled if payday already passed, so nothing is back-filled
      const today = U.dayKey(Date.now()); const cur = today.slice(0, 7);
      st.salaryLast = M.salaryDueDate(cur, st.payday) <= today ? cur : U.addMonths(cur, -1);
    }
  });
  /** Adds any salary that is due. Returns the number of entries added. */
  S.runSalary = (now) => {
    const r = M.dueSalaries(state, now || Date.now());
    if (!r.tx.length && r.last === state.settings.salaryLast) return 0;
    commit((s) => { r.tx.forEach((x) => s.tx.push(x)); s.settings.salaryLast = r.last; });
    return r.tx.length;
  };

  /* settings */
  S.setSetting = (k, v) => commit((s) => { s.settings[k] = v; });

  root.Sugo.store = S;
})(window);
