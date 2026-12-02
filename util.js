/* Sugo – small utilities (works in browser and Node) */
(function (root) {
  'use strict';
  const U = {};

  U.uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

  U.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  U.pad = (n) => String(n).padStart(2, '0');

  /** Local calendar day key "YYYY-MM-DD" from a timestamp. */
  U.dayKey = (ts) => {
    const d = new Date(ts);
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  };
  U.monthKey = (ts) => U.dayKey(ts).slice(0, 7);
  U.timeKey = (ts) => {
    const d = new Date(ts);
    return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
  };

  U.isDayKey = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00:00').getTime());

  U.addDays = (key, n) => {
    const [y, m, d] = key.split('-').map(Number);
    return U.dayKey(new Date(y, m - 1, d + n).getTime());
  };
  U.addMonths = (mk, n) => {
    const [y, m] = mk.split('-').map(Number);
    return U.dayKey(new Date(y, m - 1 + n, 1).getTime()).slice(0, 7);
  };
  U.tsFrom = (dayKey, time) => new Date(dayKey + 'T' + (time || '12:00') + ':00').getTime();
  U.dayOfWeek = (key) => new Date(key + 'T12:00:00').getDay();

  U.isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /**
   * Parse user-typed money. Understands "1.500.000", "1,500,000", "12,5", "12.5", "Rp 20.000".
   * Returns NaN when it is not a number.
   */
  U.parseAmount = (v) => {
    if (typeof v === 'number') return v;
    let s = String(v == null ? '' : v).trim().replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : NaN;
  };

  U.round2 = (n) => Math.round(n * 100) / 100;
  U.sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);
  U.clone = (o) => JSON.parse(JSON.stringify(o));

  root.Sugo = root.Sugo || {};
  root.Sugo.util = U;
  if (typeof module !== 'undefined' && module.exports) module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
