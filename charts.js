/* Sugo – tiny SVG charts (no dependencies). */
(function (root) {
  'use strict';
  const U = root.Sugo.util;
  const C = {};

  /**
   * Donut / pie chart.
   * slices: [{value, color}]  opts: {top, sub, label}
   * Works for 0 slices (empty ring), a single 100% slice, and many slices.
   */
  C.donut = function (slices, opts) {
    opts = opts || {};
    const r = 38;
    const circ = 2 * Math.PI * r;
    const list = slices.filter((s) => U.isNum(s.value) && s.value > 0);
    const total = U.sum(list, (s) => s.value);
    let acc = 0;
    const arcs = list.map((s) => {
      const len = (s.value / total) * circ;
      const gap = list.length > 1 ? Math.min(0.8, len / 3) : 0;
      const el = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${Math.max(0, len - gap).toFixed(3)} ${(circ - len + gap).toFixed(3)}" stroke-dashoffset="${(-acc).toFixed(3)}" transform="rotate(-90 50 50)"/>`;
      acc += len;
      return el;
    }).join('');
    const label = U.esc(opts.label || 'chart');
    return `<svg class="donut" viewBox="0 0 100 100" role="img" aria-label="${label}">
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="#202c37" stroke-width="14"/>${arcs}
      ${opts.top ? `<text x="50" y="${opts.sub ? 49 : 53}" text-anchor="middle" class="dn-top">${U.esc(opts.top)}</text>` : ''}
      ${opts.sub ? `<text x="50" y="60" text-anchor="middle" class="dn-sub">${U.esc(opts.sub)}</text>` : ''}
    </svg>`;
  };

  /** Sparkline path for a list of numbers. */
  C.sparkline = function (values, color) {
    const w = 200; const h = 60; const pad = 4;
    const v = values.filter(U.isNum);
    if (v.length < 2) return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line x1="0" y1="${h - pad}" x2="${w}" y2="${h - pad}" stroke="${color || '#0b1316'}" stroke-width="2.5"/></svg>`;
    const min = Math.min.apply(null, v); const max = Math.max.apply(null, v);
    const span = max - min || 1;
    const pts = v.map((n, i) => `${((i / (v.length - 1)) * w).toFixed(1)},${(h - pad - ((n - min) / span) * (h - pad * 2)).toFixed(1)}`).join(' ');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${color || '#0b1316'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  };

  root.Sugo.charts = C;
})(window);
