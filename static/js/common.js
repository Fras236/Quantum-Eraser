/* Quantum Eraser WebTool - shared physics + helpers (no dependencies). */
'use strict';

const QE = (() => {
  // ---------------------------------------------------------------- physics
  function sinc(x) { return Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x; }

  /**
   * Relative intensity at screen position x (metres) for a double slit.
   *  p.a      slit width (m)
   *  p.d      slit separation, centre to centre (m)
   *  p.lambda wavelength (m)
   *  p.L      slit-to-screen distance (m)
   *  p.mode   'none'    - no which-path markers (ordinary double slit)
   *           'markers' - slit 1 horizontal polariser, slit 2 vertical (which-path known)
   *           'eraser'  - markers + analyser (eraser) polariser at angle p.phi (rad)
   * Normalised so the ordinary double slit peaks at 1.
   */
  function intensity(x, p) {
    const s = x / Math.sqrt(x * x + p.L * p.L);           // sin(theta)
    const env = sinc(Math.PI * p.a * s / p.lambda) ** 2;   // single-slit envelope
    const dphi = 2 * Math.PI * p.d * s / p.lambda;         // path phase difference
    const { t1, t2, k } = weights(p);
    return env * (t1 + t2 + 2 * k * Math.cos(dphi)) / 2;
  }

  /** Transmission of each slit's light and the interference coefficient. */
  function weights(p) {
    if (p.mode === 'markers') return { t1: 0.5, t2: 0.5, k: 0 };
    if (p.mode === 'eraser') {
      const c = Math.cos(p.phi), s = Math.sin(p.phi);
      return { t1: 0.5 * c * c, t2: 0.5 * s * s, k: 0.5 * c * s };
    }
    return { t1: 0.5, t2: 0.5, k: 0.5 };
  }

  /** Fringe visibility (contrast) predicted for these settings, 0..1. */
  function visibility(p) {
    const { t1, t2, k } = weights(p);
    return (t1 + t2) > 0 ? Math.abs(2 * k) / (t1 + t2) : 0;
  }

  /** Fraction of light reaching the screen compared with no polarisers. */
  function transmission(p) {
    const { t1, t2 } = weights(p);
    return t1 + t2;
  }

  /** Default half-width of the screen to show: central envelope + first side lobes. */
  function autoHalfWidth(p) { return 1.6 * p.lambda * p.L / p.a; }

  // ---------------------------------------------------------------- colour
  /** Approximate visible colour for a wavelength in nm -> [r,g,b] 0..255 */
  function wavelengthToRGB(nm) {
    let r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else if (nm <= 780) { r = 1; }
    let f = 1;
    if (nm < 420) f = 0.3 + 0.7 * (nm - 380) / 40;
    else if (nm > 700) f = 0.3 + 0.7 * (780 - nm) / 80;
    const gam = 0.8;
    return [r, g, b].map(c => Math.round(255 * Math.pow(c * f, gam)));
  }

  // ---------------------------------------------------------------- saving
  function toast(msg, ms = 2600) {
    let el = document.getElementById('qe-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qe-toast'; el.className = 'toast';
      el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), ms);
  }

  /** Save a data: URL. Uses the desktop app's native Save dialog when available. */
  async function saveDataURL(filename, dataURL) {
    const api = window.pywebview && window.pywebview.api;
    if (api && api.save_file) {
      try {
        const res = await api.save_file(filename, dataURL);
        if (res && res.ok) toast('Saved: ' + res.path);
        else if (res && res.cancelled) toast('Save cancelled');
        else toast('Could not save: ' + (res && res.error ? res.error : 'unknown error'));
      } catch (e) { toast('Could not save: ' + e); }
      return;
    }
    const a = document.createElement('a');
    a.href = dataURL; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Downloaded ' + filename);
  }

  function saveCanvas(canvas, filename) { return saveDataURL(filename, canvas.toDataURL('image/png')); }

  function saveText(text, filename, mime = 'text/csv') {
    const b64 = btoa(unescape(encodeURIComponent(text)));
    return saveDataURL(filename, `data:${mime};base64,${b64}`);
  }

  function timestamp() {
    const d = new Date(), z = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
  }

  // ---------------------------------------------------------------- plotting
  /** Draw a line plot of y(x) with axes on a canvas. series: [{xs, ys, color, width, dash}] */
  function linePlot(canvas, { series, xLabel, yLabel, xMin, xMax, yMax = 1, title }) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const m = { l: 62, r: 18, t: title ? 34 : 16, b: 48 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H);
    const X = x => m.l + (x - xMin) / (xMax - xMin) * pw;
    const Y = y => m.t + ph - (y / yMax) * ph;

    ctx.font = '13px Segoe UI, system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.fillStyle = '#b8c4d2'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const xv of niceTicks(xMin, xMax, 8)) {
      ctx.beginPath(); ctx.moveTo(X(xv), m.t); ctx.lineTo(X(xv), m.t + ph); ctx.stroke();
      ctx.fillText(fmt(xv), X(xv), m.t + ph + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const yv of niceTicks(0, yMax, 5)) {
      ctx.beginPath(); ctx.moveTo(m.l, Y(yv)); ctx.lineTo(m.l + pw, Y(yv)); ctx.stroke();
      ctx.fillText(fmt(yv), m.l - 6, Y(yv));
    }
    ctx.strokeStyle = '#6b7a8c'; ctx.strokeRect(m.l, m.t, pw, ph);
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#dde5ee';
    ctx.fillText(xLabel, m.l + pw / 2, H - 6);
    if (title) { ctx.textBaseline = 'top'; ctx.font = '600 14px Segoe UI, system-ui, sans-serif'; ctx.fillText(title, W / 2, 8); ctx.font = '13px Segoe UI, system-ui, sans-serif'; }
    ctx.save(); ctx.translate(16, m.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textBaseline = 'middle'; ctx.fillText(yLabel, 0, 0); ctx.restore();

    ctx.save(); ctx.beginPath(); ctx.rect(m.l, m.t, pw, ph); ctx.clip();
    for (const s of series) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2; ctx.setLineDash(s.dash || []);
      ctx.beginPath();
      s.xs.forEach((x, i) => { const px = X(x), py = Y(s.ys[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.stroke();
    }
    ctx.restore(); ctx.setLineDash([]);
    return { X, Y, m, pw, ph };
  }

  function niceTicks(a, b, n) {
    const span = b - a; if (span <= 0) return [a];
    const raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw) || 10 * mag;
    const out = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function fmt(v) { return Math.abs(v) >= 100 ? v.toFixed(0) : +v.toPrecision(3) + ''; }

  /** Brighten/limit a colour so it is visible on a dark plot. */
  function plotColor(rgb) { const [r, g, b] = rgb.map(c => Math.max(c, 70)); return `rgb(${r},${g},${b})`; }

  // ---------------------------------------------------------------- UI helpers
  /** Bind a range input to an <output>; returns a getter. */
  function bindRange(id, format, onChange) {
    const input = document.getElementById(id);
    const out = document.querySelector(`output[for="${id}"]`);
    const update = () => { if (out) out.textContent = format(+input.value); onChange && onChange(); };
    input.addEventListener('input', update);
    if (out) out.textContent = format(+input.value);
    return () => +input.value;
  }

  return {
    sinc, intensity, visibility, transmission, autoHalfWidth, weights,
    wavelengthToRGB, plotColor, linePlot,
    saveCanvas, saveText, saveDataURL, toast, timestamp, bindRange,
  };
})();
