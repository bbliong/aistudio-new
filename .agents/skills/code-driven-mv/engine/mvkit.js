/* mvkit.js — Code-Driven MV engine (v3)
 * One deterministic function of time: MV.renderFrame(t) draws the whole film at t.
 * Data comes from build/data.js (window.MV_DATA) produced by scripts/timeline.py build.
 * Scenes register with MV.scene(name, drawFn). Timing lives in storyboard.json, never in scene files.
 *
 * Layers per frame:  world (shots + transitions + camera punch, motion-blurred)
 *                 -> post (grade, gated bloom, radial CA, vignette)
 *                 -> overlays (title card, lyrics — always crisp, never shake)
 *                 -> grain (dynamic, last) -> HUD (preview only)
 */
(function () {
  'use strict';
  const MV = (window.MV = window.MV || {});
  const D = () => window.MV_DATA || {};

  /* ------------------------------------------------------------------ math */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const remap = (x, a, b, c = 0, d = 1, clip = true) => {
    const u = (x - a) / (b - a || 1e-9);
    return lerp(c, d, clip ? clamp(u) : u);
  };
  const smoothstep = (a, b, x) => { const u = clamp((x - a) / (b - a || 1e-9)); return u * u * (3 - 2 * u); };
  const fract = (x) => x - Math.floor(x);

  const ease = {
    linear: (u) => u,
    inQuad: (u) => u * u, outQuad: (u) => 1 - (1 - u) * (1 - u),
    inOutQuad: (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
    inCubic: (u) => u * u * u, outCubic: (u) => 1 - Math.pow(1 - u, 3),
    inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
    inQuart: (u) => u * u * u * u, outQuart: (u) => 1 - Math.pow(1 - u, 4),
    inOutQuart: (u) => (u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2),
    inExpo: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
    outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
    inOutExpo: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2),
    inSine: (u) => 1 - Math.cos((u * Math.PI) / 2), outSine: (u) => Math.sin((u * Math.PI) / 2),
    inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
    inBack: (u) => 2.70158 * u * u * u - 1.70158 * u * u,
    outBack: (u) => 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2),
    inOutBack: (u) => { const c = 2.5949095; return u < 0.5 ? (Math.pow(2 * u, 2) * ((c + 1) * 2 * u - c)) / 2 : (Math.pow(2 * u - 2, 2) * ((c + 1) * (u * 2 - 2) + c) + 2) / 2; },
    outElastic: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  };
  const E = (name) => (typeof name === 'function' ? name : ease[name] || ease.inOutCubic);

  /** Closed-form damped spring 0 -> 1. t in seconds. */
  function spring(t, o = {}) {
    if (t <= 0) return 0;
    const k = o.stiffness ?? 170, c = o.damping ?? 14, m = o.mass ?? 1;
    const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }

  /** Keyframes: keys = [[t, value, ease?], ...]; value may be number | number[] | {k:number}. Ease applies on the way INTO the key. */
  function key(t, keys) {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e1] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1];
        const u = E(e1 || 'inOutCubic')(clamp((t - t0) / (t1 - t0 || 1e-9)));
        return mix(v0, v1, u);
      }
    }
    return keys[keys.length - 1][1];
  }
  function mix(a, b, u) {
    if (typeof a === 'number') return lerp(a, b, u);
    if (Array.isArray(a)) return a.map((x, i) => lerp(x, b[i], u));
    const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], u); return o;
  }

  /* --------------------------------------------------------- determinism */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  const hash2 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
  function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }
  function noise2(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
  }
  function fbm(x, y, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); f *= 2; a *= 0.5; } return s; }
  /** Stepped time for hand-made "boil" (animate on twos/threes). */
  const boil = (t, fps = 12) => Math.floor(t * fps) / fps;

  /* -------------------------------------------------------------- colour */
  function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  function mixColor(a, b, u) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)); }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  /** Shadow colour = base pushed darker and toward a hue (never pure black/grey). */
  function shade(hex, amt = 0.5, toward = '#1b1530') { return mixColor(hex, toward, amt); }

  /* --------------------------------------------------------------- canvas */
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ---------------------------------------------------------------- audio */
  function bsearch(arr, t) { // index of last element <= t, or -1
    let lo = 0, hi = arr.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
  }
  function frameVal(name, t) {
    const F = D().frames; if (!F || !F[name]) return 0;
    const arr = F[name], x = t * F.fps, i = Math.floor(x), u = x - i;
    if (i < 0) return arr[0] || 0; if (i >= arr.length - 1) return arr[arr.length - 1] || 0;
    return lerp(arr[i], arr[i + 1], u);
  }
  const _times = {};
  function times(name) { // cached numeric arrays of event times
    if (_times[name]) return _times[name];
    const d = D(); let a = [];
    if (name === 'beats') a = d.beats || [];
    else if (name === 'downbeats') a = d.downbeats || [];
    else if (name === 'hits') a = (d.hits || []).map((h) => (typeof h === 'number' ? h : h.t));
    else if (name === 'stops') a = (d.hits || []).filter((h) => h.stop).map((h) => h.t);
    return (_times[name] = a);
  }
  /** Pulse that is 1 on the event and decays exponentially; `pre` adds anticipation before the next event. */
  function pulse(name, t, decay = 0.14, pre = 0) {
    const arr = times(name); const i = bsearch(arr, t);
    let v = i >= 0 ? Math.exp(-(t - arr[i]) / decay) : 0;
    if (pre > 0 && i + 1 < arr.length) { const dt = arr[i + 1] - t; if (dt < pre) v = Math.max(v, Math.pow(1 - dt / pre, 2) * 0.5); }
    return v;
  }
  function phase(name, t) { // 0..1 position between events
    const arr = times(name); const i = bsearch(arr, t);
    if (i < 0 || i + 1 >= arr.length) return 0;
    return (t - arr[i]) / (arr[i + 1] - arr[i]);
  }
  function sectionAt(t) { const S = D().sections || []; for (const s of S) if (t >= s.start && t < s.end) return s; return S[S.length - 1] || null; }

  /** Everything a scene may want to react to at time t. All 0..1. */
  function audio(t) {
    const sec = sectionAt(t);
    return {
      rms: frameVal('rms', t), low: frameVal('low', t), mid: frameVal('mid', t), high: frameVal('high', t),
      onset: frameVal('onset', t), vocal: frameVal('vocal', t) || frameVal('mid', t), bright: frameVal('centroid', t),
      energy: frameVal('energy', t) || frameVal('rms', t),            // slow (≈2 s) energy, good for colour/scale budgets
      beat: pulse('beats', t, 0.12), downbeat: pulse('downbeats', t, 0.22), hit: pulse('hits', t, 0.35),
      beatPhase: phase('beats', t), barPhase: phase('downbeats', t),
      beatIndex: bsearch(times('beats'), t), barIndex: bsearch(times('downbeats'), t),
      section: sec, sectionLabel: sec ? sec.label : '', sectionP: sec ? clamp((t - sec.start) / (sec.end - sec.start)) : 0,
      intensity: sec && sec.intensity != null ? sec.intensity : 0.5,
    };
  }
  /** Event times inside [a,b). */
  function eventsIn(name, a, b) { return times(name).filter((x) => x >= a && x < b); }

  /* --------------------------------------------------------------- camera */
  const camera = {
    /** Apply camera {x,y,zoom,rot} where x/y are offsets in px and zoom is around (cx,cy). */
    apply(ctx, c = {}, W = MV.W, H = MV.H) {
      const z = c.zoom ?? 1, cx = c.cx ?? W / 2, cy = c.cy ?? H / 2;
      ctx.translate(cx, cy); if (c.rot) ctx.rotate(c.rot); ctx.scale(z, z); ctx.translate(-cx - (c.x || 0), -cy - (c.y || 0));
    },
    /** Smooth noise shake; amp in px. Zero-mean, deterministic. */
    shake(t, amp = 6, freq = 9, seed = 1) { return { x: noise1(t * freq + seed * 17.3) * amp, y: noise1(t * freq + seed * 41.7 + 100) * amp, rot: noise1(t * freq * 0.7 + seed * 7.1 + 200) * amp * 0.0006 }; },
    /** Operator hand: slow two-sine float. */
    hand(t, amp = 4, seed = 1) { return { x: (Math.sin(t * 0.73 + seed) + 0.5 * Math.sin(t * 1.91 + seed * 2)) * amp, y: (Math.sin(t * 0.61 + seed * 3) + 0.5 * Math.sin(t * 1.37 + seed * 5)) * amp * 0.6 }; },
  };
  /** 2.5D parallax layer: ONE distance per layer; scale & travel derive from it (card 8.9). cam: {x,y,zoom}. */
  function layer(ctx, cam, dist, fn, W = MV.W, H = MV.H) {
    const d = Math.max(0.05, dist), z = 1 + ((cam.zoom ?? 1) - 1) / d;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2 - (cam.x || 0) / d, -H / 2 - (cam.y || 0) / d);
    fn(ctx); ctx.restore();
  }

  /* ------------------------------------------------------------ textures */
  const _tex = {};
  function noiseTexture(w, h, seed = 1, scale = 0.02, oct = 4, key = '') {
    const id = `n${w}x${h}s${seed}k${scale}o${oct}${key}`; if (_tex[id]) return _tex[id];
    const c = makeCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (fbm(x * scale + seed * 13.1, y * scale + seed * 7.7, oct) * 0.5 + 0.5) * 255, i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return (_tex[id] = c);
  }
  /** Paper / canvas texture tile (fibres + mottling), multiply it over a scene. */
  function paperTexture(w = 512, h = 512, seed = 3, tint = '#efe6d2') {
    const id = `p${w}${h}${seed}${tint}`; if (_tex[id]) return _tex[id];
    const c = makeCanvas(w, h), g = c.getContext('2d'); g.fillStyle = tint; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), r = rng(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, m = fbm(x * 0.015 + seed, y * 0.015, 4) * 14 + (r() - 0.5) * 10;
      img.data[i] += m; img.data[i + 1] += m; img.data[i + 2] += m * 0.9;
    }
    g.putImageData(img, 0, 0); g.globalAlpha = 0.06; g.strokeStyle = '#6b5a40';
    for (let k = 0; k < 260; k++) { g.lineWidth = 0.5 + r(); g.beginPath(); const x = r() * w, y = r() * h, a = r() * 6.28, l = 6 + r() * 26; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    return (_tex[id] = c);
  }

  /* -------------------------------------------------------------- drawing */
  const draw = {
    glow(ctx, x, y, r, color = '#ffd9a0', alpha = 1) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, alpha)); g.addColorStop(0.35, rgba(color, alpha * 0.35)); g.addColorStop(1, rgba(color, 0));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
    },
    vgrad(ctx, stops, x = 0, y = 0, w = MV.W, h = MV.H) { // stops: [[0,'#hex'],[1,'#hex']]
      const g = ctx.createLinearGradient(0, y, 0, y + h); for (const [o, c] of stops) g.addColorStop(o, c); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    },
    rays(ctx, x, y, { n = 9, len = 1400, width = 0.09, color = '#fff2cc', alpha = 0.12, rot = 0 } = {}) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len); g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len, a - width / 2, a + width / 2); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    },
    /** Hand-drawn wobbly polyline: points jitter on a stepped clock so lines "boil" like real animation. */
    wobble(ctx, pts, { amp = 1.6, seed = 1, t = 0, fps = 12, close = false } = {}) {
      const bt = boil(t, fps) * 10; ctx.beginPath();
      pts.forEach(([x, y], i) => { const jx = noise2(i * 3.1 + seed, bt) * amp, jy = noise2(i * 5.7 + seed + 50, bt) * amp; i ? ctx.lineTo(x + jx, y + jy) : ctx.moveTo(x + jx, y + jy); });
      if (close) ctx.closePath();
    },
    /** Soft contact shadow under an object (grounding — cheap and hugely effective). */
    contactShadow(ctx, x, y, w, h = w * 0.18, color = '#000', alpha = 0.28) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2); g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 7); ctx.fill(); ctx.restore();
    },
    /** Paper cut-out: fill a path with white border + offset soft shadow. */
    cutout(ctx, pathFn, fill, { border = '#fbf6ea', borderW = 6, shadow = 'rgba(30,20,10,0.35)', blur = 14, ox = 5, oy = 8 } = {}) {
      ctx.save(); ctx.shadowColor = shadow; ctx.shadowBlur = blur; ctx.shadowOffsetX = ox; ctx.shadowOffsetY = oy;
      ctx.beginPath(); pathFn(ctx); if (border) { ctx.lineJoin = 'round'; ctx.lineWidth = borderW * 2; ctx.strokeStyle = border; ctx.stroke(); }
      ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fill(); ctx.restore();
    },
  };

  /* ---------------------------------------------------- stateless particles */
  const fx = {
    /** Continuous emitter, analytically evaluated (no state ⇒ seekable). spawn(r, i) -> {x,y,vx,vy,size,rot,spin}. */
    particles(ctx, t, o) {
      const { seed = 1, rate = 30, life = 2, t0 = 0, t1 = 1e9, gravity = 0, drag = 0, spawn, render } = o;
      if (t < t0) return; const first = Math.max(0, Math.floor((t - life - t0) * rate)), last = Math.floor((Math.min(t, t1) - t0) * rate);
      for (let i = first; i <= last; i++) {
        const r = rng(seed * 100003 + i), born = t0 + i / rate + r() / rate * 0.9, age = t - born; if (age < 0 || age > life) continue;
        const p = spawn(r, i); const k = drag > 0 ? (1 - Math.exp(-drag * age)) / drag : age;
        p.x += p.vx * k; p.y += p.vy * k + 0.5 * gravity * age * age; p.rot = (p.rot || 0) + (p.spin || 0) * age;
        render(ctx, p, age / life, r);
      }
    },
    /** One-shot burst at age seconds since trigger (use on hits). */
    burst(ctx, age, { seed = 1, n = 24, x = MV.W / 2, y = MV.H / 2, speed = 600, life = 0.9, gravity = 500, drag = 2.2, color = '#ffe1a8', size = 6, render } = {}) {
      if (age < 0 || age > life) return; const u = age / life, k = (1 - Math.exp(-drag * age)) / drag;
      for (let i = 0; i < n; i++) {
        const r = rng(seed * 7919 + i), a = r() * Math.PI * 2, v = speed * (0.35 + r() * 0.65), px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 0.5 * gravity * age * age;
        if (render) { render(ctx, { x: px, y: py, a, i }, u, r); continue; }
        ctx.save(); ctx.globalAlpha = (1 - u) * (1 - u); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, size * (1 - u * 0.6) * (0.5 + r()), 0, 7); ctx.fill(); ctx.restore();
      }
    },
    rain(ctx, t, { seed = 5, count = 140, speed = 1700, angle = 0.18, len = 34, color = '#dfe8f2', alpha = 0.45, width = 1.4, W = MV.W, H = MV.H } = {}) {
      ctx.save(); ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath();
      const dx = Math.sin(angle), dy = Math.cos(angle);
      for (let i = 0; i < count; i++) { const r = rng(seed * 31 + i), sp = speed * (0.7 + r() * 0.6), cyc = (H + 200) / sp, ph = fract(t / cyc + r()), y = -100 + ph * (H + 200), x = r() * (W + 400) - 200 + (y * dx) / dy; const l = len * (0.6 + r() * 0.8); ctx.moveTo(x, y); ctx.lineTo(x - dx * l, y - dy * l); }
      ctx.stroke(); ctx.restore();
    },
    dust(ctx, t, { seed = 9, count = 60, color = '#fff3d6', alpha = 0.5, size = 2.2, drift = 18, W = MV.W, H = MV.H } = {}) {
      ctx.save(); ctx.fillStyle = color;
      for (let i = 0; i < count; i++) { const r = rng(seed * 13 + i), x = fract(r() + noise1(t * 0.05 + i) * 0.03 + t * drift / W * (r() - 0.3)) * W, y = fract(r() - t * drift * 0.4 / H * (0.5 + r())) * H, tw = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i); ctx.globalAlpha = alpha * tw; ctx.beginPath(); ctx.arc(x, y, size * (0.4 + r()), 0, 7); ctx.fill(); }
      ctx.restore();
    },
  };

  /* ------------------------------------------------------------ transitions */
  // Each: (ctx, A, B, u /*0..1 linear*/, o /*options*/, t). A = outgoing shot canvas, B = incoming.
  function ghosts(ctx, img, x, y, dx, dy, n, alpha = 1) { // cheap directional motion blur
    if (n <= 1) { ctx.globalAlpha = alpha; ctx.drawImage(img, x, y); ctx.globalAlpha = 1; return; }
    for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5; ctx.globalAlpha = alpha / (i + 1) * (i === 0 ? 1 : 1); ctx.drawImage(img, x + dx * k, y + dy * k); }
    ctx.globalAlpha = 1;
  }
  function avgDraw(ctx, img, n, place) { // running-average multi-draw (place(i,k) -> [x,y,s])
    for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1) - 0.5; const [x, y, s] = place(k); ctx.globalAlpha = 1 / (i + 1); ctx.save(); ctx.translate(MV.W / 2 + x, MV.H / 2 + y); ctx.scale(s, s); ctx.drawImage(img, -MV.W / 2, -MV.H / 2); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  const dirVec = (d) => ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d] || [-1, 0]);
  let _noiseMask = null, _maskSmall = null, _tmpT = null;
  const transitions = {
    cut(ctx, A, B, u) { ctx.drawImage(u < 1 ? A : B, 0, 0); },
    /** Directional push: both frames travel together; blur sized by velocity. */
    push(ctx, A, B, u, o) {
      const [dx, dy] = dirVec(o.dir || 'left'), e = E(o.ease || 'inOutExpo')(u), W = MV.W, H = MV.H;
      const v = Math.abs(E(o.ease || 'inOutExpo')(clamp(u + 0.02)) - E(o.ease || 'inOutExpo')(clamp(u - 0.02))) / 0.04; // relative speed
      const n = Math.min(9, 1 + Math.round(v * 3)), bl = v * 60 * (o.blur ?? 1);
      const ox = dx * W * e, oy = dy * H * e;
      ctx.save(); avgDraw(ctx, A, n, (k) => [ox + dx * bl * k, oy + dy * bl * k, 1]); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(ox - dx * W, oy - dy * H, W, H); ctx.clip(); avgDraw(ctx, B, n, (k) => [ox - dx * W + dx * bl * k, oy - dy * H + dy * bl * k, 1]); ctx.restore();
    },
    /** Whip pan: very fast push with heavy smear in the middle. */
    whip(ctx, A, B, u, o) { transitions.push(ctx, A, B, u, { ease: 'inOutQuart', blur: 2.6, ...o }); },
    /** Push the camera through a point of A into B (zoomThrough). o.x,o.y = focus. */
    zoom(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, fx_ = o.x ?? W / 2, fy = o.y ?? H / 2, e = E(o.ease || 'inExpo');
      const draw1 = (img, s, alpha, n, ds) => { for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1); const ss = s * (1 + ds * k); ctx.save(); ctx.globalAlpha = alpha / (i + 1); ctx.translate(fx_, fy); ctx.scale(ss, ss); ctx.translate(-fx_, -fy); ctx.drawImage(img, 0, 0); ctx.restore(); } };
      if (u < 0.5) { const p = e(u / 0.5); draw1(A, 1 + p * (o.depth ?? 3), 1, 1 + Math.round(p * 7), p * 0.25); }
      else { const p = E('outExpo')((u - 0.5) / 0.5); ctx.drawImage(A, 0, 0); draw1(B, lerp(0.6, 1, p), 1, 1 + Math.round((1 - p) * 6), (1 - p) * 0.12); }
    },
    /** Circular iris from a point (match a round object across shots). */
    iris(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, x = o.x ?? W / 2, y = o.y ?? H / 2, e = E(o.ease || 'inOutCubic')(u), R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.02;
      const r = o.close ? R * (1 - e) : R * e; ctx.drawImage(o.close ? B : A, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.clip(); ctx.drawImage(o.close ? A : B, 0, 0); ctx.restore();
      if (o.ring && u > 0.02 && u < 0.98) { ctx.save(); ctx.strokeStyle = o.ring; ctx.lineWidth = (o.ringW ?? 8) * Math.sin(u * Math.PI); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore(); }
    },
    /** Angled soft-edge wipe. o.angle (rad), o.soft (px), o.edge colour line. */
    wipe(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, ang = o.angle ?? 0.25, soft = o.soft ?? 120, e = E(o.ease || 'inOutCubic')(u);
      const ca = Math.cos(ang), sa = Math.sin(ang), span = Math.abs(W * ca) + Math.abs(H * sa) + soft * 2, pos = -span / 2 + e * span;
      if (!_tmpT) _tmpT = makeCanvas(W, H); const g = _tmpT.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(B, 0, 0);
      const cx = W / 2 + ca * pos, cy = H / 2 + sa * pos, gr = g.createLinearGradient(cx - ca * soft, cy - sa * soft, cx + ca * soft, cy + sa * soft);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      ctx.drawImage(A, 0, 0); ctx.drawImage(_tmpT, 0, 0);
      if (o.edge) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g2 = ctx.createLinearGradient(cx - ca * soft, cy - sa * soft, cx + ca * soft, cy + sa * soft); g2.addColorStop(0, rgba(o.edge, 0)); g2.addColorStop(0.5, rgba(o.edge, 0.55 * Math.sin(u * Math.PI))); g2.addColorStop(1, rgba(o.edge, 0)); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    },
    /** Organic dissolve through a noise field (ink bleed / paper burn / frost). o.edge colour, o.scale noise size. */
    ink(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, sw = 240, sh = Math.round((240 * H) / W);
      if (!_noiseMask) { _noiseMask = new Float32Array(sw * sh); for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) _noiseMask[y * sw + x] = fbm(x * (o.scale ?? 0.035), y * (o.scale ?? 0.035), 5) * 0.5 + 0.5 + (o.radial ? (Math.hypot(x / sw - 0.5, y / sh - 0.5) - 0.3) * o.radial : 0); _maskSmall = makeCanvas(sw, sh); }
      const thr = lerp(-0.1, 1.1, E(o.ease || 'inOutSine')(u)), soft = o.soft ?? 0.08, g = _maskSmall.getContext('2d'), img = g.createImageData(sw, sh);
      for (let i = 0; i < _noiseMask.length; i++) { const a = clamp((thr - _noiseMask[i]) / soft + 0.5); img.data[i * 4 + 3] = a * 255; }
      g.putImageData(img, 0, 0);
      if (!_tmpT) _tmpT = makeCanvas(W, H); const t2 = _tmpT.getContext('2d'); t2.globalCompositeOperation = 'source-over'; t2.clearRect(0, 0, W, H); t2.drawImage(B, 0, 0);
      t2.globalCompositeOperation = 'destination-in'; t2.imageSmoothingEnabled = true; t2.drawImage(_maskSmall, 0, 0, W, H); t2.globalCompositeOperation = 'source-over';
      ctx.drawImage(A, 0, 0); ctx.drawImage(_tmpT, 0, 0);
      if (o.edge) { // glowing rim at the threshold
        for (let i = 0; i < _noiseMask.length; i++) { const d = Math.abs(thr - _noiseMask[i]) / (soft * 1.6); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = clamp(1 - d) * 255; }
        g.putImageData(img, 0, 0); t2.clearRect(0, 0, W, H); t2.fillStyle = o.edge; t2.fillRect(0, 0, W, H); t2.globalCompositeOperation = 'destination-in'; t2.drawImage(_maskSmall, 0, 0, W, H); t2.globalCompositeOperation = 'source-over';
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(u * Math.PI) * (o.edgeAlpha ?? 0.9); ctx.drawImage(_tmpT, 0, 0); ctx.restore();
      }
    },
    /** Warm flash peak at the cut (never full white). Use on heavy hits. */
    flash(ctx, A, B, u, o) {
      ctx.drawImage(u < 0.5 ? A : B, 0, 0); const k = Math.pow(Math.sin(u * Math.PI), 2) * (o.amount ?? 0.38);
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba(o.color || '#ffe3b8', k); ctx.fillRect(0, 0, MV.W, MV.H); ctx.restore();
    },
    /** Staggered panels (rhythmic). o.n strips, o.dir 'h'|'v'. */
    slices(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, n = o.n ?? 6, vert = o.dir !== 'h'; ctx.drawImage(A, 0, 0);
      for (let i = 0; i < n; i++) {
        const st = (i / n) * (o.stagger ?? 0.45), p = E(o.ease || 'outExpo')(clamp((u - st) / (1 - (o.stagger ?? 0.45)))), sz = (vert ? W : H) / n;
        ctx.save(); ctx.beginPath(); if (vert) ctx.rect(i * sz, 0, sz + 1, H); else ctx.rect(0, i * sz, W, sz + 1); ctx.clip();
        const off = (1 - p) * (vert ? H : W) * (i % 2 ? 1 : -1); ctx.drawImage(B, vert ? 0 : off, vert ? off : 0); ctx.restore();
      }
    },
    /** Custom shape mask (match cut on a shape). o.shape(ctx, e) builds a path. */
    shape(ctx, A, B, u, o) { const e = E(o.ease || 'inOutCubic')(u); ctx.drawImage(A, 0, 0); ctx.save(); ctx.beginPath(); o.shape(ctx, e); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore(); },
    /** RGB-split slice glitch (electronic tracks only). */
    glitch(ctx, A, B, u, o) {
      const W = MV.W, H = MV.H, src = u < 0.5 ? A : B, k = Math.sin(u * Math.PI), r = rng(Math.floor(u * 30) + (o.seed || 1));
      ctx.drawImage(src, 0, 0); for (let i = 0; i < 9; i++) { const y = r() * H, h = 10 + r() * 90, dx = (r() - 0.5) * 220 * k; ctx.drawImage(src, 0, y, W, h, dx, y, W, h); }
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.35 * k; ctx.drawImage(src, 14 * k, 0); ctx.restore();
    },
    /** Plain dissolve — allowed only between sections with a stated reason (lint warns). */
    dissolve(ctx, A, B, u, o) { ctx.drawImage(A, 0, 0); ctx.globalAlpha = E(o.ease || 'inOutSine')(u); ctx.drawImage(B, 0, 0); ctx.globalAlpha = 1; },
  };

  /* ------------------------------------------------------------- scenes */
  const scenes = {};
  /** Register a scene. fn(ctx, s) where s = shot context (see makeShotCtx). */
  function scene(name, fn) { scenes[name] = typeof fn === 'function' ? { draw: fn } : fn; }

  function shotIndexAt(t) { const S = D().shots || []; let lo = 0, hi = S.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (S[m].start <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function lyricAt(t) { const L = D().lyrics || []; for (let i = 0; i < L.length; i++) if (t >= L[i].start && t < L[i].end) return L[i]; return null; }

  function makeShotCtx(shot, t) {
    const lt = t - shot.start, dur = shot.end - shot.start, W = MV.W, H = MV.H;
    const beats = eventsIn('beats', shot.start - 1e-6, shot.end).map((b) => b - shot.start);
    const bars = eventsIn('downbeats', shot.start - 1e-6, shot.end).map((b) => b - shot.start);
    const hits = eventsIn('hits', shot.start - 1e-6, shot.end).map((b) => b - shot.start);
    const ly = lyricAt(t);
    const lines = (D().lyrics || []).filter((l) => l.end > shot.start && l.start < shot.end).map((l) => ({ ...l, start: l.start - shot.start, end: l.end - shot.start }));
    const s = {
      t, lt, dur, p: clamp(lt / dur), W, H, shot, params: shot.params || {}, palette: shot.palette || {}, a: audio(t),
      beats, bars, hits, lines, lyric: ly, lyricP: ly ? clamp((t - ly.start) / (ly.end - ly.start)) : 0,
      rng: (k = 0) => rng((shot.seed || hashStr(shot.id)) + k),
      /** eased 0..1 progress of a sub-action starting at local time t0 lasting d seconds. */
      at: (t0, d = 0.6, e = 'outCubic') => E(e)(clamp((lt - t0) / d)),
      /** local time of k-th beat / bar in this shot (negative k counts from end). */
      beat: (k) => beats[k < 0 ? beats.length + k : k] ?? (k < 0 ? 0 : dur),
      bar: (k) => bars[k < 0 ? bars.length + k : k] ?? (k < 0 ? 0 : dur),
      /** action that lands ON beat k: starts `lead` s earlier (anticipation) — card 5 rule. */
      onBeat: (k, lead = 0.3, e = 'outBack') => E(e)(clamp((lt - (beats[k] ?? dur) + lead) / lead)),
      key: (keys) => key(lt, keys),
      since: (lt0) => lt - lt0,
      word: (li, wi) => { const l = lines[li]; return l && l.words ? l.words[wi] : null; },
    };
    return s;
  }
  function hashStr(str = '') { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  function drawPlaceholder(ctx, s) { // animatic card for shots whose scene isn't written yet
    const sh = s.shot, W = s.W, H = s.H, col = (sh.palette && sh.palette.main) || '#3a4a5c';
    draw.vgrad(ctx, [[0, shade(col, 0.15, '#ffffff')], [1, shade(col, 0.55)]]);
    const z = 1 + s.p * 0.05 * (sh.camera === 'push' ? 1 : sh.camera === 'pull' ? -1 : 0);
    ctx.save(); camera.apply(ctx, { zoom: z }); ctx.fillStyle = rgba('#ffffff', 0.08 + s.a.beat * 0.1); ctx.beginPath(); ctx.arc(W / 2, H / 2, 160 + s.a.low * 60, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = '600 44px "Noto Sans SC","Microsoft YaHei",sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${sh.id}  ·  ${sh.size || '?'}  ·  ${sh.camera || '?'}  ·  ${sh.section || ''}`, 80, 120);
    ctx.font = '32px "Noto Sans SC","Microsoft YaHei",sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
    wrapText(ctx, sh.visual || sh.imagery || '(未写画面)', 80, 190, W - 160, 46);
    if (sh.highlight) { ctx.fillStyle = '#ffd36b'; ctx.fillText('★ HIGHLIGHT', 80, H - 200); }
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(80, H - 150, (W - 160) * s.p, 6);
  }
  function wrapText(ctx, text, x, y, maxW, lh) { let line = ''; for (const ch of String(text)) { if (ctx.measureText(line + ch).width > maxW) { ctx.fillText(line, x, y); y += lh; line = ch; } else line += ch; } if (line) ctx.fillText(line, x, y); }

  /* ------------------------------------------------------------- lyrics */
  /* Card 11: read speed, land 2–6 frames before the vocal, enter ease-out 0.3–0.6 s, exit shorter ease-in,
     scale around the baseline, text is still during its read window, one accent word per line. */
  function lyricTiming(L, i, o) {
    const l = L[i], fps = MV.fps, lead = (o.leadFrames ?? 4) / fps, enter = o.enter ?? 0.42, exit = o.exit ?? 0.24;
    const land = l.start - lead, inStart = land - enter;
    const next = L[i + 1]; let outEnd = l.end + (o.tail ?? 0.18);
    if (next) outEnd = Math.min(outEnd, next.start - (o.leadFrames ?? 4) / fps - enter * 0.35);
    outEnd = Math.max(outEnd, land + 0.6);
    return { inStart, land, outStart: outEnd - exit, outEnd };
  }
  function lyricStyle() { return Object.assign({ mode: 'line', position: 'bottom', size: 54, font: '"Noto Serif SC","Source Han Serif SC","Songti SC",serif', weight: 600, color: '#fbf5ea', accent: '#ffcf7a', dim: 'rgba(251,245,234,0.38)', shadow: 'rgba(10,8,14,0.65)', scrim: 0.32, letterSpacing: 2, y: null, enterStyle: 'rise' }, D().lyricsStyle || {}); }
  function drawLyrics(ctx, t) {
    const L = D().lyrics || []; if (!L.length) return; const o = lyricStyle(); if (o.mode === 'none') return;
    const W = MV.W, H = MV.H, sh = (D().shots || [])[shotIndexAt(t)] || {};
    if (sh.lyrics === false) return; // a shot that carries the words in its own artwork
    let scrimDrawn = false;
    for (let i = 0; i < L.length; i++) {
      const l = L[i]; if (!l.text || !l.text.trim()) continue; const tm = lyricTiming(L, i, o);
      if (t < tm.inStart || t > tm.outEnd) continue;
      const pin = E('outCubic')(clamp((t - tm.inStart) / (tm.land - tm.inStart))), pout = E('inCubic')(clamp((t - tm.outStart) / (tm.outEnd - tm.outStart)));
      const alpha = pin * (1 - pout);
      const pos = l.position || sh.lyricPos || o.position, size = l.size || o.size;
      const y = o.y ?? (pos === 'center' ? H * 0.5 : pos === 'top' ? H * 0.14 : H - 96);
      if (o.scrim > 0 && !scrimDrawn && pos === 'bottom') { scrimDrawn = true; const g = ctx.createLinearGradient(0, H - 300, 0, H); g.addColorStop(0, 'rgba(8,6,12,0)'); g.addColorStop(1, `rgba(8,6,12,${o.scrim * alpha})`); ctx.fillStyle = g; ctx.fillRect(0, H - 300, W, 300); }
      ctx.save(); ctx.font = `${o.weight} ${size}px ${o.font}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${o.letterSpacing}px`;
      const chars = Array.from(l.text), widths = chars.map((c) => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0);
      let x = W / 2 - total / 2; const baseY = y + size * 0.35;
      const accent = l.accent != null ? l.accent : -1; // char index range start for accent word
      const accentLen = l.accentLen || 0;
      for (let c = 0; c < chars.length; c++) {
        let cx = x, cy = baseY, sc = 1, ca = alpha;
        if (o.mode === 'kinetic') { // per-char spring rise, baseline-anchored
          const st = tm.inStart + c * (o.stagger ?? 0.028), sp = spring(t - st, { stiffness: 260, damping: 20 });
          cy = baseY + (1 - sp) * size * 0.55; sc = 0.6 + 0.4 * sp; ca = clamp((t - st) / 0.12) * (1 - pout);
        } else if (o.enterStyle === 'rise') cy = baseY + (1 - pin) * size * 0.32 - pout * size * 0.12;
        else if (o.enterStyle === 'scale') sc = 0.92 + 0.08 * pin;
        ctx.save(); ctx.translate(cx + widths[c] / 2, cy); ctx.scale(sc, sc); ctx.globalAlpha = ca;
        ctx.shadowColor = o.shadow; ctx.shadowBlur = size * 0.32; ctx.shadowOffsetY = size * 0.04;
        let col = o.color; if (c >= accent && c < accent + accentLen) col = o.accent;
        if (o.mode === 'karaoke' && l.words && l.words.length) { // fill sweep by word/char timing
          const wt = charTime(l, c); const f = clamp((t - wt.start) / Math.max(0.05, wt.end - wt.start));
          ctx.fillStyle = o.dim; ctx.fillText(chars[c], -widths[c] / 2, 0); ctx.shadowColor = 'transparent';
          if (f > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-widths[c] / 2, -size * 1.2, widths[c] * f, size * 1.6); ctx.clip(); ctx.fillStyle = col; ctx.fillText(chars[c], -widths[c] / 2, 0); ctx.restore(); }
        } else { ctx.fillStyle = col; ctx.fillText(chars[c], -widths[c] / 2, 0); }
        ctx.restore(); x += widths[c];
      }
      ctx.restore();
    }
  }
  function charTime(l, c) { // map char index -> timing from words (words may be multi-char)
    let k = 0; for (const w of l.words) { const n = Array.from(w.text || '').length || 1; if (c < k + n) { const d = (w.end - w.start) / n; return { start: w.start + d * (c - k), end: w.start + d * (c - k + 1) }; } k += n; }
    return { start: l.end, end: l.end };
  }

  /* --------------------------------------------------------- title card */
  /* Card 7: shown 5–8 s over a LIVE intro, dissolves (alpha↓ + blur↑ + spacing↑) across a phrase, never a hard exit. */
  function drawTitle(ctx, t) {
    const T = D().titleCard; if (!T || !T.title) return; const W = MV.W, H = MV.H;
    const s0 = T.start ?? 0.4, d0 = T.dissolveAt ?? s0 + 6, dd = T.dissolveDur ?? 1.4; if (t < s0 || t > d0 + dd) return;
    const pin = clamp((t - s0) / 1.1), pout = E('inOutSine')(clamp((t - d0) / dd));
    const lay = T.layout || 'center', titleSize = T.size || (lay === 'center' ? 112 : 76);
    const font = T.font || '"Noto Serif SC","Source Han Serif SC",serif', col = T.color || '#fbf3e4', acc = T.accent || '#e9b56f';
    ctx.save(); ctx.globalAlpha = 1 - pout; if (pout > 0.01) ctx.filter = `blur(${(pout * 14).toFixed(1)}px)`;
    const sp = (T.spacing ?? 10) + pout * 26; if ('letterSpacing' in ctx) ctx.letterSpacing = `${sp}px`;
    ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(8,6,12,0.55)'; ctx.shadowBlur = 30;
    const chars = Array.from(T.title); ctx.font = `${T.weight || 700} ${titleSize}px ${font}`;
    let cx, cy, align;
    if (lay === 'corner') { cx = 110; cy = 190; align = 'left'; } else if (lay === 'lower') { cx = W / 2; cy = H * 0.74; align = 'center'; } else { cx = W / 2; cy = H * 0.47; align = 'center'; }
    const widths = chars.map((c) => ctx.measureText(c).width + sp), tw = widths.reduce((a, b) => a + b, 0);
    let x = align === 'center' ? cx - tw / 2 : cx;
    chars.forEach((c, i) => { const p = E('outCubic')(clamp((t - s0 - i * 0.09) / 0.9)); ctx.save(); ctx.globalAlpha = (1 - pout) * p; ctx.fillStyle = col; ctx.translate(x, cy + (1 - p) * 26); ctx.fillText(c, 0, 0); ctx.restore(); x += widths[i]; });
    const sub = [T.artist, T.subtitle].filter(Boolean).join('   ·   ');
    if (sub) { ctx.font = `400 ${Math.round(titleSize * 0.3)}px ${font}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${6 + pout * 18}px`; ctx.fillStyle = acc; ctx.globalAlpha = (1 - pout) * clamp((t - s0 - 0.6) / 1); ctx.textAlign = align; ctx.fillText(sub, align === 'center' ? cx : cx + 4, cy + titleSize * 0.72); }
    if (T.rule !== false) { ctx.globalAlpha = (1 - pout) * pin; ctx.fillStyle = acc; const rw = 120 * E('outExpo')(pin); ctx.fillRect(align === 'center' ? cx - rw / 2 : cx + 4, cy + titleSize * 0.22, rw, 2); }
    ctx.restore();
  }

  /* --------------------------------------------------------------- post */
  let _bloomS = null, _bloomB = null, _post = null, _grain = [];
  function postStyle(shot) { return Object.assign({ grade: null, bloom: 0.35, bloomThreshold: 0.72, bloomColor: null, ca: 0.0016, vignette: 0.32, vignetteColor: '#0d0a14', grain: 0.045, halation: 0 }, D().post || {}, (shot && shot.post) || {}); }
  function applyPost(ctx, src, t, shot) {
    const o = postStyle(shot), W = MV.W, H = MV.H;
    if (!_post) _post = makeCanvas(W, H);
    const P = _post.getContext('2d');
    // 1) grade (CSS filter in one pass) + radial chromatic aberration
    P.globalCompositeOperation = 'source-over'; P.globalAlpha = 1; P.filter = o.grade || 'none'; P.clearRect(0, 0, W, H); P.drawImage(src, 0, 0); P.filter = 'none';
    if (o.ca > 0) { // radial: R scaled out, B scaled in about the centre ⇒ offset grows linearly with radius
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const ch = (scale, color) => { const T = _getTmp(), g = T.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(scale, scale); g.drawImage(_post, -W / 2, -H / 2); g.restore(); g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(T, 0, 0); };
      ch(1 + o.ca, '#ff0000'); ch(1, '#00ff00'); ch(1 - o.ca, '#0000ff'); ctx.globalCompositeOperation = 'source-over';
    } else { ctx.drawImage(_post, 0, 0); }
    // 2) gated bloom: only luminance above threshold, blurred twice, screened back
    if (o.bloom > 0) {
      const sw = W >> 2, sh = H >> 2; if (!_bloomS) { _bloomS = makeCanvas(sw, sh); _bloomB = makeCanvas(sw, sh); }
      const g = _bloomS.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, sw, sh); g.drawImage(ctx.canvas, 0, 0, sw, sh);
      const img = g.getImageData(0, 0, sw, sh), d = img.data, th = o.bloomThreshold, k = 1 / (1 - th);
      const tint = o.bloomColor ? hexToRgb(o.bloomColor).map((v) => v / 255) : null;
      for (let i = 0; i < d.length; i += 4) { const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255, m = Math.max(0, L - th) * k; if (tint) { d[i] = 255 * m * tint[0]; d[i + 1] = 255 * m * tint[1]; d[i + 2] = 255 * m * tint[2]; } else { d[i] *= m; d[i + 1] *= m; d[i + 2] *= m; } }
      g.putImageData(img, 0, 0); const b = _bloomB.getContext('2d'); b.clearRect(0, 0, sw, sh); b.filter = 'blur(6px)'; b.drawImage(_bloomS, 0, 0); b.filter = 'blur(18px)'; b.globalCompositeOperation = 'lighter'; b.drawImage(_bloomS, 0, 0); b.globalCompositeOperation = 'source-over'; b.filter = 'none';
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = clamp(o.bloom); ctx.imageSmoothingEnabled = true; ctx.drawImage(_bloomB, 0, 0, W, H); ctx.restore();
    }
    // 3) vignette tinted toward the film's shadow colour (never pure black)
    if (o.vignette > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6); g.addColorStop(0, rgba(o.vignetteColor, 0)); g.addColorStop(1, rgba(o.vignetteColor, o.vignette)); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }
  let _tmpC = null; function _getTmp() { if (!_tmpC) _tmpC = makeCanvas(MV.W, MV.H); return _tmpC; }
  function applyGrain(ctx, t, shot) {
    const o = postStyle(shot); if (!(o.grain > 0)) return;
    if (!_grain.length) for (let k = 0; k < 6; k++) { const c = makeCanvas(256, 256), g = c.getContext('2d'), img = g.createImageData(256, 256), r = rng(900 + k); for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() + r() + r() - 1.5) * 120; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); _grain.push(c); }
    const f = Math.round(t * MV.fps), r = rng(f * 7 + 3), tile = _grain[f % _grain.length];
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = clamp(o.grain * 4); const pat = ctx.createPattern(tile, 'repeat');
    ctx.translate(-r() * 256, -r() * 256); ctx.fillStyle = pat; ctx.fillRect(0, 0, MV.W + 256, MV.H + 256); ctx.restore();
  }

  /* -------------------------------------------------------------- world */
  let _A = null, _B = null, _world = null, _acc = null;
  function drawShot(ctx, shot, t) {
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, MV.W, MV.H);
    const s = makeShotCtx(shot, t), sc = scenes[shot.scene || shot.id];
    try { if (sc) sc.draw(ctx, s); else drawPlaceholder(ctx, s); }
    catch (err) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#400'; ctx.fillRect(0, 0, MV.W, MV.H); ctx.fillStyle = '#fff'; ctx.font = '28px monospace'; ctx.fillText(`${shot.id}: ${err.message}`, 40, 60); MV.errors.push(`${shot.id}@${t.toFixed(2)}: ${err.message}`); }
    ctx.restore();
  }
  /** Scene clock with hit-stop: on hits flagged stop, scene time crawls for ~2 frames (顿帧感). */
  function sceneTime(t) {
    const S = times('stops'); const i = bsearch(S, t); if (i < 0) return t;
    const dt = t - S[i], hold = (D().hitStop ?? 2.5) / MV.fps; return dt < hold ? S[i] + dt * 0.15 : t - hold * 0.85;
  }
  function drawWorld(ctx, t) {
    const S = D().shots || []; if (!S.length) { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, MV.W, MV.H); return; }
    const W = MV.W, H = MV.H; if (!_A) { _A = makeCanvas(W, H); _B = makeCanvas(W, H); }
    const st = sceneTime(t);
    // which boundary transition (if any) covers t? transition on shot i+1 runs over [b - dur*(1-anchor), b + dur*anchor]
    let i = shotIndexAt(t), tr = null, a = null, b = null;
    for (const k of [i, i + 1]) {
      const sh = S[k]; if (!sh || k === 0 || !sh.trans || sh.trans.type === 'cut') continue;
      const d = sh.trans.dur ?? 0.5, an = sh.trans.anchor ?? 0.0, t0 = sh.start - d * (1 - an), t1 = sh.start + d * an;
      if (t >= t0 && t < t1) { tr = sh.trans; a = S[k - 1]; b = sh; tr._u = (t - t0) / (t1 - t0); break; }
    }
    // global punch on heavy hits (camera "kick"), applied to the whole world
    const hp = pulse('hits', t, 0.18), punch = 1 + hp * (D().punch ?? 0.014);
    ctx.save(); if (punch !== 1) { ctx.translate(W / 2, H / 2); ctx.scale(punch, punch); ctx.translate(-W / 2, -H / 2); }
    if (tr) {
      drawShot(_A.getContext('2d'), a, st); drawShot(_B.getContext('2d'), b, st);
      (transitions[tr.type] || transitions.push)(ctx, _A, _B, clamp(tr._u), tr, t);
    } else drawShot(ctx, S[i], st);
    ctx.restore();
  }

  /* ------------------------------------------------------- frame / init */
  MV.errors = [];
  /** Render the full frame at time t. opts.samples>1 → shutter motion blur (world only). */
  function renderFrame(t, opts = {}) {
    const W = MV.W, H = MV.H, ctx = MV.ctx; if (!_world) { _world = makeCanvas(W, H); _acc = makeCanvas(W, H); }
    const shot = (D().shots || [])[shotIndexAt(t)];
    const n = Math.max(1, opts.samples ?? MV.samples ?? 1), shutter = opts.shutter ?? 0.5;
    const wctx = _world.getContext('2d');
    if (n === 1) drawWorld(wctx, t);
    else {
      const ac = _acc.getContext('2d'); ac.globalCompositeOperation = 'source-over';
      for (let k = 0; k < n; k++) { const ts = t + ((k + 0.5) / n - 0.5) * (shutter / MV.fps); drawWorld(wctx, ts); ac.globalAlpha = 1 / (k + 1); ac.drawImage(_world, 0, 0); }
      ac.globalAlpha = 1; wctx.globalAlpha = 1; wctx.drawImage(_acc, 0, 0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    applyPost(ctx, _world, t, shot);
    if (MV.overlay) MV.overlay(ctx, t, audio(t)); // optional project hook (e.g. persistent frame/border)
    drawTitle(ctx, t); drawLyrics(ctx, t); applyGrain(ctx, t, shot);
    if (MV.hud) drawHud(ctx, t, shot);
  }
  function drawHud(ctx, t, shot) {
    const a = audio(t), ly = lyricAt(t); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, MV.W, 44);
    ctx.fillStyle = '#fff'; ctx.font = '22px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`${t.toFixed(2)}s  ${shot ? shot.id : '-'}  [${a.sectionLabel}]  bar ${a.barIndex + 1} beat ${a.beatIndex + 1}  ${ly ? '♪ ' + ly.text : ''}`, 14, 30);
    ctx.fillStyle = `rgba(255,80,80,${a.beat})`; ctx.fillRect(MV.W - 70, 8, 28, 28); ctx.fillStyle = `rgba(255,220,80,${a.downbeat})`; ctx.fillRect(MV.W - 36, 8, 28, 28);
    ctx.restore();
  }

  async function loadFonts() {
    const F = D().fonts || []; for (const f of F) { try { const ff = new FontFace(f.family, `url("${f.url}")`, f.descriptors || {}); await ff.load(); document.fonts.add(ff); } catch (e) { console.warn('font failed', f, e); MV.errors.push('font: ' + f.url); } }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  }
  async function loadScripts(list) { for (const src of list) await new Promise((res) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { MV.errors.push('script: ' + src); res(); }; document.head.appendChild(s); }); }

  async function init(canvas) {
    const d = D(), m = d.meta || {}; MV.W = m.width || 1920; MV.H = m.height || 1080; MV.fps = m.fps || 30; MV.duration = m.duration || 0;
    canvas.width = MV.W; canvas.height = MV.H; MV.canvas = canvas; MV.ctx = canvas.getContext('2d');
    await loadScripts(d.scripts || []);           // lib/*.js then scenes/*.js (ordered by build)
    await loadFonts();
    for (const sc of Object.values(scenes)) if (sc.setup) await sc.setup();
    if (MV.setup) await MV.setup();
    renderFrame(0); MV.ready = true; window.MV_READY = true;
  }

  Object.assign(MV, {
    W: 1920, H: 1080, fps: 30, clamp, lerp, remap, smoothstep, fract, ease, E, spring, key, mix, rng, hash, noise1, noise2, fbm, boil,
    hexToRgb, rgbToHex, mixColor, rgba, shade, makeCanvas, audio, pulse, phase, eventsIn, sectionAt, lyricAt, shotIndexAt,
    camera, layer, draw, fx, transitions, scene, scenes, noiseTexture, paperTexture, wrapText, renderFrame, drawWorld, init,
    lyricTiming, sceneTime,
  });
})();
