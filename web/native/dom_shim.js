// Lightweight Headless DOM + Software 2D Canvas Rasterizer + Three.js Compat Shim
// Runs real ForgeADE Three.js scenes natively inside macOS JavaScriptCore + Apple Metal
// Zero browser, zero WebKit, zero embedded play controls (controlled by Arca Studio's TimelineBar!).
(function (g) {
  'use strict';

  function parseColor(c, alphaMul) {
    let r = 255, gg = 255, b = 255, a = 1;
    if (typeof c === 'string') {
      const s = c.trim();
      if (s === 'transparent' || s === 'none') return [0, 0, 0, 0];
      if (s[0] === '#') {
        const h = s.slice(1);
        if (h.length === 3) {
          r = parseInt(h[0] + h[0], 16); gg = parseInt(h[1] + h[1], 16); b = parseInt(h[2] + h[2], 16);
        } else if (h.length >= 6) {
          r = parseInt(h.slice(0, 2), 16); gg = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
          if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255;
        }
      } else {
        const m = s.match(/rgba?\s*\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
        if (m) {
          r = Number(m[1]); gg = Number(m[2]); b = Number(m[3]);
          a = m[4] !== undefined ? Number(m[4]) : 1;
        }
      }
    }
    return [r & 255, gg & 255, b & 255, Math.max(0, Math.min(1, a * (alphaMul === undefined ? 1 : alphaMul)))];
  }

  function makeGrad(kind, args) {
    return {
      _kind: kind,
      _args: args,
      _stops: [],
      addColorStop(t, col) { this._stops.push({ t: Math.max(0, Math.min(1, t)), c: parseColor(col, 1) }); this._stops.sort((a, b) => a.t - b.t); }
    };
  }

  function sampleGrad(gr, x, y, w, h, alphaMul) {
    let t = 0;
    if (gr._kind === 'rad') {
      const cx = gr._args[3], cy = gr._args[4], r0 = gr._args[2], r1 = Math.max(1e-4, gr._args[5]);
      const d = Math.hypot(x - cx, y - cy);
      t = (d - r0) / Math.max(1e-4, r1 - r0);
    } else {
      const x0 = gr._args[0], y0 = gr._args[1], x1 = gr._args[2], y1 = gr._args[3];
      const dx = x1 - x0, dy = y1 - y0, len2 = Math.max(1e-4, dx * dx + dy * dy);
      t = ((x - x0) * dx + (y - y0) * dy) / len2;
    }
    t = Math.max(0, Math.min(1, t));
    const st = gr._stops;
    if (!st.length) return [255, 255, 255, 0];
    if (t <= st[0].t) return [st[0].c[0], st[0].c[1], st[0].c[2], st[0].c[3] * alphaMul];
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], b = st[i + 1];
      if (t <= b.t) {
        const k = (t - a.t) / Math.max(1e-5, b.t - a.t);
        return [
          (a.c[0] + (b.c[0] - a.c[0]) * k) | 0,
          (a.c[1] + (b.c[1] - a.c[1]) * k) | 0,
          (a.c[2] + (b.c[2] - a.c[2]) * k) | 0,
          (a.c[3] + (b.c[3] - a.c[3]) * k) * alphaMul
        ];
      }
    }
    const last = st[st.length - 1].c;
    return [last[0], last[1], last[2], last[3] * alphaMul];
  }

  // Real software RGBA buffer backing every offscreen 2D CanvasTexture (capped to 128x128 for fast zero-lag Metal upload!)
  function makeCtx2D(el) {
    const MAX_DIM = 128;
    const ensureBuf = () => {
      const rw = Math.max(1, el.width | 0);
      const rh = Math.max(1, el.height | 0);
      const scale = Math.min(1, MAX_DIM / Math.max(rw, rh));
      const bw = Math.max(1, Math.round(rw * scale));
      const bh = Math.max(1, Math.round(rh * scale));
      if (!el._buf || el._bw !== bw || el._bh !== bh) {
        el._bw = bw; el._bh = bh; el._sx = bw / rw; el._sy = bh / rh;
        el._buf = new Uint8Array(bw * bh * 4);
      }
    };
    const blendPx = (ix, iy, r, gg, b, a) => {
      if (ix < 0 || iy < 0 || ix >= el._bw || iy >= el._bh || a <= 0.002) return;
      const o = (iy * el._bw + ix) * 4;
      const buf = el._buf;
      if (a >= 0.995) {
        buf[o] = r; buf[o + 1] = gg; buf[o + 2] = b; buf[o + 3] = 255;
      } else {
        const da = buf[o + 3] / 255;
        const oa = a + da * (1 - a);
        if (oa > 0.001) {
          buf[o] = Math.round((r * a + buf[o] * da * (1 - a)) / oa);
          buf[o + 1] = Math.round((gg * a + buf[o + 1] * da * (1 - a)) / oa);
          buf[o + 2] = Math.round((b * a + buf[o + 2] * da * (1 - a)) / oa);
          buf[o + 3] = Math.round(oa * 255);
        }
      }
    };
    const drawLine = (x0, y0, x1, y1, col, lw) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      const rad = Math.max(0, Math.floor((lw - 1) * 0.5));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round(x0 + (x1 - x0) * t);
        const py = Math.round(y0 + (y1 - y0) * t);
        for (let oy = -rad; oy <= rad; oy++) {
          for (let ox = -rad; ox <= rad; ox++) blendPx(px + ox, py + oy, col[0], col[1], col[2], col[3]);
        }
      }
    };

    let pathPts = [];
    const ctx = {
      fillStyle: '#fff', strokeStyle: '#000', lineWidth: 1, font: '16px sans-serif',
      textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over',
      shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none',
      clearRect(x, y, w, h) {
        ensureBuf();
        const x0 = Math.max(0, Math.floor(x * el._sx)), y0 = Math.max(0, Math.floor(y * el._sy));
        const x1 = Math.min(el._bw, Math.ceil((x + w) * el._sx)), y1 = Math.min(el._bh, Math.ceil((y + h) * el._sy));
        for (let py = y0; py < y1; py++) {
          for (let px = x0; px < x1; px++) {
            const o = (py * el._bw + px) * 4;
            el._buf[o] = 0; el._buf[o + 1] = 0; el._buf[o + 2] = 0; el._buf[o + 3] = 0;
          }
        }
      },
      fillRect(x, y, w, h) {
        ensureBuf();
        const sx = el._sx, sy = el._sy;
        const x0 = Math.max(0, Math.floor(x * sx)), y0 = Math.max(0, Math.floor(y * sy));
        const x1 = Math.min(el._bw, Math.ceil((x + w) * sx)), y1 = Math.min(el._bh, Math.ceil((y + h) * sy));
        const fs = ctx.fillStyle;
        if (fs && fs._kind) {
          for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) {
              const c = sampleGrad(fs, px / sx, py / sy, el.width, el.height, ctx.globalAlpha);
              blendPx(px, py, c[0], c[1], c[2], c[3]);
            }
          }
        } else {
          const c = parseColor(fs, ctx.globalAlpha);
          for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) blendPx(px, py, c[0], c[1], c[2], c[3]);
          }
        }
      },
      strokeRect(x, y, w, h) {
        ensureBuf();
        const c = parseColor(ctx.strokeStyle, ctx.globalAlpha);
        const sx = el._sx, sy = el._sy;
        drawLine(x * sx, y * sy, (x + w) * sx, y * sy, c, Math.max(1, ctx.lineWidth * sx));
        drawLine((x + w) * sx, y * sy, (x + w) * sx, (y + h) * sy, c, Math.max(1, ctx.lineWidth * sx));
        drawLine((x + w) * sx, (y + h) * sy, x * sx, (y + h) * sy, c, Math.max(1, ctx.lineWidth * sx));
        drawLine(x * sx, (y + h) * sy, x * sx, y * sy, c, Math.max(1, ctx.lineWidth * sx));
      },
      beginPath() { pathPts = []; },
      closePath() { if (pathPts.length > 1) pathPts.push(pathPts[0]); },
      moveTo(x, y) { pathPts = [[x, y]]; },
      lineTo(x, y) { pathPts.push([x, y]); },
      quadraticCurveTo(cx, cy, x, y) { pathPts.push([cx, cy], [x, y]); },
      bezierCurveTo(_c1x, _c1y, c2x, c2y, x, y) { pathPts.push([c2x, c2y], [x, y]); },
      arc(cx, cy, r) {
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          pathPts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
        }
      },
      ellipse(cx, cy, rx, ry) {
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          pathPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
        }
      },
      rect(x, y, w, h) { pathPts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; },
      roundRect(x, y, w, h) { ctx.rect(x, y, w, h); },
      fill() {
        ensureBuf();
        if (pathPts.length < 3) return;
        const sx = el._sx, sy = el._sy;
        const pts = pathPts.map(p => [p[0] * sx, p[1] * sy]);
        let minY = 1e9, maxY = -1e9;
        for (let i = 0; i < pts.length; i++) {
          if (pts[i][1] < minY) minY = pts[i][1];
          if (pts[i][1] > maxY) maxY = pts[i][1];
        }
        const y0 = Math.max(0, Math.floor(minY));
        const y1 = Math.min(el._bh - 1, Math.ceil(maxY));
        const fs = ctx.fillStyle;
        const solidC = (fs && fs._kind) ? null : parseColor(fs, ctx.globalAlpha);
        const xs = [];
        for (let py = y0; py <= y1; py++) {
          xs.length = 0;
          const yc = py + 0.5;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const yi = pts[i][1], yj = pts[j][1];
            if ((yi > yc) !== (yj > yc)) {
              const xi = pts[i][0], xj = pts[j][0];
              xs.push(xi + (yc - yi) * (xj - xi) / (yj - yi));
            }
          }
          xs.sort((a, b) => a - b);
          for (let k = 0; k + 1 < xs.length; k += 2) {
            const xStart = Math.max(0, Math.floor(xs[k]));
            const xEnd = Math.min(el._bw - 1, Math.ceil(xs[k + 1]));
            for (let px = xStart; px <= xEnd; px++) {
              const c = solidC || sampleGrad(fs, px / sx, py / sy, el.width, el.height, ctx.globalAlpha);
              blendPx(px, py, c[0], c[1], c[2], c[3]);
            }
          }
        }
      },
      stroke() {
        ensureBuf();
        const c = parseColor(ctx.strokeStyle, ctx.globalAlpha);
        const sx = el._sx, sy = el._sy;
        const lw = Math.max(1, ctx.lineWidth * sx);
        for (let i = 0; i + 1 < pathPts.length; i++) {
          drawLine(pathPts[i][0] * sx, pathPts[i][1] * sy, pathPts[i + 1][0] * sx, pathPts[i + 1][1] * sy, c, lw);
        }
      },
      clip() {}, save() {}, restore() {},
      translate() {}, rotate() {}, scale() {}, setTransform() {}, resetTransform() {},
      fillText(_s, x, y) {
        ensureBuf();
        const c = parseColor(ctx.fillStyle, ctx.globalAlpha * 0.85);
        const sx = el._sx, sy = el._sy;
        const w = Math.min(el._bw - Math.floor(x * sx), Math.max(4, Math.round(String(_s || '').length * 4 * sx)));
        const h = Math.max(2, Math.round(6 * sy));
        for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) blendPx(Math.floor(x * sx) + px, Math.floor(y * sy) - h + py, c[0], c[1], c[2], c[3]);
      },
      strokeText() {},
      measureText(s) { return { width: String(s || '').length * 8 }; },
      createLinearGradient(x0, y0, x1, y1) { return makeGrad('lin', [x0, y0, x1, y1]); },
      createRadialGradient(x0, y0, r0, x1, y1, r1) { return makeGrad('rad', [x0, y0, r0, x1, y1, r1]); },
      createPattern() { return null; }, setLineDash() {}, drawImage() {},
      createImageData(w, h) {
        const len = Math.max(4, (w | 0) * (h | 0) * 4);
        return { data: new Uint8ClampedArray(len), width: w | 0, height: h | 0 };
      },
      getImageData(_x, _y, w, h) {
        ensureBuf();
        const outW = Math.max(1, w | 0), outH = Math.max(1, h | 0);
        const out = new Uint8ClampedArray(outW * outH * 4);
        for (let py = 0; py < outH; py++) {
          const sy = Math.min(el._bh - 1, Math.floor(py * el._bh / outH));
          for (let px = 0; px < outW; px++) {
            const sx = Math.min(el._bw - 1, Math.floor(px * el._bw / outW));
            const so = (sy * el._bw + sx) * 4, d = (py * outW + px) * 4;
            out[d] = el._buf[so]; out[d + 1] = el._buf[so + 1]; out[d + 2] = el._buf[so + 2]; out[d + 3] = el._buf[so + 3];
          }
        }
        return { data: out, width: outW, height: outH };
      },
      putImageData(img) {
        if (!img || !img.data) return;
        ensureBuf();
        const sw = Math.max(1, img.width | 0), sh = Math.max(1, img.height | 0);
        for (let py = 0; py < el._bh; py++) {
          const iy = Math.min(sh - 1, Math.floor(py * sh / el._bh));
          for (let px = 0; px < el._bw; px++) {
            const ix = Math.min(sw - 1, Math.floor(px * sw / el._bw));
            const so = (iy * sw + ix) * 4, d = (py * el._bw + px) * 4;
            el._buf[d] = img.data[so]; el._buf[d + 1] = img.data[so + 1]; el._buf[d + 2] = img.data[so + 2]; el._buf[d + 3] = img.data[so + 3];
          }
        }
      },
    };
    return ctx;
  }

  function makeEl(tag) {
    const listeners = {};
    const el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: '', className: '', innerHTML: '', textContent: '', value: '1', checked: false,
      width: 128, height: 128, _buf: null, _bw: 0, _bh: 0, _sx: 1, _sy: 1,
      style: {}, dataset: { t: '0.42', mood: 'dusk', time: 'day' }, children: [],
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      appendChild(c) { this.children.push(c); return c; },
      removeChild() {}, setAttribute() {}, getAttribute() { return ''; },
      addEventListener(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
      removeEventListener() {},
      querySelector() { return makeEl('DIV'); },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: g.innerWidth || 800, height: g.innerHeight || 600 }; },
      getContext() { if (!el._ctx) el._ctx = makeCtx2D(el); return el._ctx; },
      toDataURL() { return ''; },
      focus() {}, blur() {}, click() {},
    };
    return el;
  }

  const body = makeEl('BODY');
  const stageEl = makeEl('CANVAS');
  stageEl.id = 'stage';

  g.document = {
    body: body,
    documentElement: makeEl('HTML'),
    head: makeEl('HEAD'),
    createElement: makeEl,
    createElementNS(_ns, tag) { return makeEl(tag); },
    getElementById(id) { return id === 'stage' || id === 'canvas' || id === 'c' ? stageEl : makeEl('DIV'); },
    querySelector() { return makeEl('DIV'); },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
  };

  try {
    Object.defineProperty(g, 'innerWidth', { configurable: true, get() { return (g.__arca && g.__arca.vpWidth()) || 960; } });
    Object.defineProperty(g, 'innerHeight', { configurable: true, get() { return (g.__arca && g.__arca.vpHeight()) || 540; } });
  } catch (_) {}
  g.devicePixelRatio = 1;
  g.window = g;
  g.location = { href: 'arca://studio', search: '', hash: '', pathname: '/' };
  if (!g.URLSearchParams) {
    g.URLSearchParams = function () {
      this.get = function () { return null; };
      this.has = function () { return false; };
    };
  }
  if (!g.gsap) {
    const nowS = () => (g.__arca && g.__arca.timeMs ? g.__arca.timeMs() : Date.now()) * 0.001;
    function makeTimeline(opts) {
      let paused = !!(opts && opts.paused);
      let dur = 16;
      let startS = nowS();
      let curT = 0;
      const tweens = [];
      const sync = () => {
        if (!paused) curT = Math.max(0, nowS() - startS);
        const p = dur > 0 ? ((curT % dur) / dur) : 0;
        for (let i = 0; i < tweens.length; i++) {
          const tw = tweens[i];
          if (tw.target && tw.vars) {
            for (const k in tw.vars) {
              if (k === 'duration' || k === 'ease' || k === 'onUpdate' || k === 'delay' || k === 'repeat') continue;
              const toV = Number(tw.vars[k]);
              const fromV = tw.from[k];
              if (!isNaN(toV) && !isNaN(fromV)) tw.target[k] = fromV + (toV - fromV) * p;
            }
            if (typeof tw.vars.onUpdate === 'function') { try { tw.vars.onUpdate(); } catch (_) {} }
          }
        }
        return p;
      };
      const tl = {
        to(target, vars) {
          const from = {};
          if (vars && vars.duration) dur = Math.max(0.1, Number(vars.duration));
          if (target && vars) {
            for (const k in vars) {
              if (typeof target[k] === 'number') from[k] = target[k];
            }
          }
          tweens.push({ target, vars: vars || {}, from });
          return tl;
        },
        from() { return tl; }, fromTo() { return tl; }, set() { return tl; }, add() { return tl; },
        play() { if (paused) { startS = nowS() - curT; paused = false; } return tl; },
        pause() { if (!paused) { curT = Math.max(0, nowS() - startS); paused = true; } return tl; },
        paused() { return paused; },
        restart() { startS = nowS(); curT = 0; paused = false; return tl; },
        seek(t) { curT = Number(t) || 0; startS = nowS() - curT; sync(); return tl; },
        progress(v) { if (v !== undefined) { curT = (Number(v) || 0) * dur; startS = nowS() - curT; sync(); return tl; } return sync(); },
        time(v) { if (v !== undefined) { curT = Number(v) || 0; startS = nowS() - curT; sync(); return tl; } sync(); return curT % dur; },
        totalTime() { sync(); return curT; },
        duration() { return dur; },
        kill() { tweens.length = 0; },
        repeat() { return tl; }, yoyo() { return tl; }, eventCallback() { return tl; }
      };
      return tl;
    }
    g.gsap = { to() { return makeTimeline(); }, from() { return makeTimeline(); }, fromTo() { return makeTimeline(); }, set() {}, timeline(opts) { return makeTimeline(opts); }, registerPlugin() {}, ticker: { add() {}, remove() {} } };
  }
  if (!g.requestAnimationFrame) {
    g.requestAnimationFrame = function () { return 0; };
  }
  g.performance = g.performance || { now() { return g.__arca ? g.__arca.timeMs() : Date.now(); } };

  const _origAdd = g.addEventListener;
  g.addEventListener = function (t, fn, opts) {
    if (_origAdd) { try { return _origAdd.call(g, t, fn, opts); } catch (_) {} }
  };
  g.removeEventListener = function () {};

  // Compatible OrbitControls wrapping ArcaOrbitControls with `.target.set()` & smooth autoRotate
  function CompatOrbitControls(camera, domElement) {
    const inner = new g.ArcaOrbitControls(camera, domElement);
    const t = inner.target;
    t.set = function (x, y, z) { t.x = x; t.y = y; t.z = z; return t; };
    t.copy = function (v) { if (v) { t.x = v.x || 0; t.y = v.y || 0; t.z = v.z || 0; } return t; };
    this._inner = inner;
    this.target = t;
    this.camera = camera;
    this.enableDamping = true;
    this.dampingFactor = 0.06;
    this.autoRotate = false;
    this.autoRotateSpeed = 0.5;
    this.enablePan = true;
    this.minDistance = 1;
    this.maxDistance = 120;
    this.maxPolarAngle = Math.PI * 0.49;
    this.minPolarAngle = 0.05;
    this.minAzimuthAngle = -Infinity;
    this.maxAzimuthAngle = Infinity;
    this._synced = false;
  }
  CompatOrbitControls.prototype.update = function () {
    if (!this._synced && this.camera && this.camera.position) {
      const dx = this.camera.position.x - this.target.x;
      const dy = this.camera.position.y - this.target.y;
      const dz = this.camera.position.z - this.target.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 0.2) {
        this._inner.distance = d;
        this._inner.yaw = Math.atan2(dz, dx);
        this._inner.pitch = Math.max(-1.4, Math.min(1.4, Math.asin(Math.max(-0.98, Math.min(0.98, dy / d)))));
      }
      this._synced = true;
    }
    if (this.autoRotate) {
      this._inner.yaw += (this.autoRotateSpeed || 0.5) * 0.004;
    }
    this._inner.update();
  };
  CompatOrbitControls.prototype.dispose = function () {};
  CompatOrbitControls.prototype.addEventListener = function () {};
  CompatOrbitControls.prototype.removeEventListener = function () {};
  g.OrbitControls = CompatOrbitControls;

  // Patch Three.js API gaps so unmodified ForgeADE Three.js scripts run smoothly & richly on Metal!
  if (g.THREE) {
    const T = g.THREE;
    if (!g.RoundedBoxGeometry) {
      g.RoundedBoxGeometry = function (w, h, d) { return new T.BoxGeometry(w || 1, h || 1, d || 1); };
    }
    T.PMREMGenerator = function () {
      this.fromScene = function () { return { texture: null, dispose() {} }; };
      this.fromEquirectangular = function () { return { texture: null, dispose() {} }; };
      this.fromCubemap = function () { return { texture: null, dispose() {} }; };
      this.compileEquirectangularShader = function () {};
      this.compileCubemapShader = function () {};
      this.dispose = function () {};
    };
    if (!T.RoomEnvironment) {
      T.RoomEnvironment = function () { return new T.Scene(); };
    }
    const OrigRenderer = T.WebGLRenderer;
    T.WebGLRenderer = function (opts) {
      const r = new OrigRenderer(opts || {});
      if (!r.domElement) r.domElement = stageEl;
      if (!r.shadowMap) r.shadowMap = { enabled: false, type: 0 };
      if (!r.setPixelRatio) r.setPixelRatio = function () {};
      if (!r.setClearColor) r.setClearColor = function () {};
      if (!r.dispose) r.dispose = function () {};
      return r;
    };
    const origSetSize = OrigRenderer.prototype.setSize;
    if (origSetSize) {
      OrigRenderer.prototype.setSize = function (w, h) {
        return origSetSize.call(this, Math.max(1, w || 800), Math.max(1, h || 600));
      };
    }
    // REAL CanvasTexture -> uploads actual software-rasterized RGBA pixels into Metal DataTexture!
    T.CanvasTexture = function (canvas) {
      let data, bw = 1, bh = 1;
      if (canvas && canvas._buf && canvas._bw > 0 && canvas._bh > 0) {
        bw = canvas._bw; bh = canvas._bh;
        data = new Uint8Array(canvas._buf.buffer.slice(0));
      } else {
        data = new Uint8Array([220, 224, 232, 255]);
      }
      const tex = new T.DataTexture(data, bw, bh);
      tex.needsUpdate = true;
      tex.flipY = false;
      return tex;
    };
    if (T.SRGBColorSpace === undefined) T.SRGBColorSpace = 'srgb';
    if (T.ACESFilmicToneMapping === undefined) T.ACESFilmicToneMapping = 4;
    if (T.PCFSoftShadowMap === undefined) T.PCFSoftShadowMap = 2;
    if (T.DoubleSide === undefined) T.DoubleSide = 2;
    if (T.BackSide === undefined) T.BackSide = 1;
    if (T.RepeatWrapping === undefined) T.RepeatWrapping = 1000;
    if (T.NoToneMapping === undefined) T.NoToneMapping = 0;
  }

  g.console = g.console || { log() {}, warn() {}, error() {}, info() {} };
})(globalThis);
