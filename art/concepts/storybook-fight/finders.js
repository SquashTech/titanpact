// Review helpers for the storybook sweep: paste-free via a script tag or eval of this file's text.
window.__dark = () => {
  const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const darkIn = (s) => [...s.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].some(([, r, g, b, a]) => (a === undefined || +a > 0.3) && lum(+r, +g, +b) < 0.25);
  const seen = new Map();
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect();
    if (r.width * r.height < 150 || r.bottom < 0 || r.top > 800) continue;
    for (const p of ['', '::before', '::after']) {
      const c = getComputedStyle(e, p || null);
      if (c.visibility === 'hidden' || +c.opacity < 0.2 || c.display === 'none' || (p && c.content === 'none')) continue;
      if (!darkIn(c.backgroundColor + ' ' + c.backgroundImage)) continue;
      const name = (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName) + p;
      if (!seen.has(name)) seen.set(name, (c.backgroundColor + ' ' + c.backgroundImage).slice(0, 110));
    }
  }
  return [...seen].filter(([k]) => !k.startsWith('.title')).map(([k, v]) => `${k} :: ${v}`);
};
window.__light = (root) => {
  const lum = (s) => { const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); if (!m || (m[4] !== undefined && +m[4] < 0.4)) return 0; return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255; };
  const seen = new Map();
  for (const e of document.querySelectorAll((root || 'body') + ' *')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(); if (r.width === 0) continue;
    const c = getComputedStyle(e);
    if (lum(c.color) < 0.62) continue;
    if (e.closest('.plate-cta, .title-cta, .resolve-button, .type-badge, .moveoffer-confirm, .evolve-button, .bottom-action-take-field')) continue;
    const name = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName + '<' + e.parentElement.className;
    if (!seen.has(name)) seen.set(name, c.color + ' "' + e.textContent.trim().slice(0, 14) + '"');
  }
  return [...seen].map(([k, v]) => `${k} :: ${v}`);
};
window.__inkOnDark = () => {
  const parse = (s) => { const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); return m ? { l: (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255, a: m[4] === undefined ? 1 : +m[4] } : null; };
  const out = new Map();
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > 900) continue;
    const c = getComputedStyle(e); const col = parse(c.color);
    if (!col || col.l > 0.3 || +c.opacity === 0) continue;
    let p = e, bgL = null;
    while (p && p !== document.body) {
      const pc = getComputedStyle(p);
      const b = parse(pc.backgroundColor);
      if (b && b.a > 0.5) { bgL = b.l; break; }
      const gi = pc.backgroundImage.match(/rgba?\([^)]*\)/g);
      if (gi) { const ls = gi.map(parse).filter((x) => x && x.a > 0.6); if (ls.length) { bgL = Math.min(...ls.map((x) => x.l)); break; } }
      p = p.parentElement;
    }
    if (bgL !== null && bgL < 0.25 && !(typeof p.className === 'string' && p.className.startsWith('title'))) {
      const name = (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName) + ' in ' + (typeof p.className === 'string' ? p.className.split(' ')[0] : p.tagName);
      if (!out.has(name)) out.set(name, '"' + e.textContent.trim().slice(0, 18) + '"');
    }
  }
  return [...out].map(([k, v]) => k + ' ' + v);
};
window.__all = () => window.__dark().concat(['--light--'], window.__light(), ['--ink--'], window.__inkOnDark());
// Rewrites the backed-up test save with its first node as `type`, then reloads onto the title.
window.__setFirst = (type) => {
  const fnv = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const dump = JSON.parse(sessionStorage.getItem('sbBackup'));
  const raw = dump['titanpact.run'];
  const save = JSON.parse(raw.slice(raw.indexOf(':', 4) + 1));
  save.run.map.nodes['r0-c0'].type = type;
  const p = JSON.stringify(save);
  localStorage.setItem('titanpact.run', 'tp1:' + fnv(p) + ':' + p);
  localStorage.removeItem('titanpact.run.bak');
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (!String(k).startsWith('titanpact.run')) set.call(this, k, v); };
  location.reload();
};
// Text whose colour is too close to the background behind it (WCAG ratio), outline-rimmed text excepted.
window.__contrast = (min = 3.2) => {
  const parse = (s) => { const m = s && s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const mix = (top, bot) => [0, 1, 2].map((i) => top[i] * top[3] + bot[i] * (1 - top[3])).concat(1);
  const out = new Map();
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const c = getComputedStyle(e);
    if (+c.opacity === 0 || c.visibility === 'hidden') continue;
    if ((c.textShadow.match(/rgb/g) || []).length >= 4) continue;
    let fg = parse(c.webkitTextFillColor && c.webkitTextFillColor !== c.color && parse(c.webkitTextFillColor)?.[3] ? c.webkitTextFillColor : c.color);
    if (!fg || fg[3] < 0.2) continue;
    let p = e, bg = null, unsure = false;
    while (p && p !== document.documentElement) {
      const pc = getComputedStyle(p);
      if (/url\(/.test(pc.backgroundImage)) { unsure = true; break; }
      const grads = (pc.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(parse).filter((x) => x[3] > 0.6);
      const b = parse(pc.backgroundColor);
      if (b && b[3] > 0.6) { bg = b; break; }
      if (grads.length) { bg = grads.reduce((a, x) => (L(x) < L(a) ? x : a)); break; }
      p = p.parentElement;
    }
    if (unsure || !bg) continue;
    const f = mix(fg, bg);
    const [hi, lo] = [L(f), L(bg)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    if (ratio >= min) continue;
    const name = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName + '<' + (e.parentElement.className || '').toString().split(' ')[0];
    if (!out.has(name)) out.set(name, ratio.toFixed(2) + ' "' + e.textContent.trim().slice(0, 16) + '"');
  }
  return [...out].map(([k, v]) => `${v} ${k}`);
};
