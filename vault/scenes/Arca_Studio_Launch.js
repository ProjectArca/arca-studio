// Arca Studio Launch Motion — Native Apple Metal 3D + HUD Kinetic Motion (BloodMotion/ArcaMotion style!)
// Zero WebKit, zero embedded play controls (controlled by Arca Studio's own TopBar Run/Pause & TimelineBar!).
// Exportable to 1080p60 MP4 via motion/arca-studio-launch/index.html + ArcaMotion.
(function () {
  'use strict';

  const DURATION = 12.0;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.Fog(0x07080d, 14, 40);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.4, 8.6);
  camera.lookAt(0, 0, 0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.autoRotate = false;

  // Lighting
  scene.add(new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.9));
  const key = new THREE.DirectionalLight(0x38bdf8, 2.2);
  key.position.set(6, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa78bfa, 1.6);
  rim.position.set(-7, 4, -5);
  scene.add(rim);

  // Subtle deep floor grid (doesn't fight HUD typography!)
  const grid = new THREE.GridHelper(32, 24, 0x102238, 0x09121e);
  grid.position.y = -2.9;
  scene.add(grid);

  // Rotating 3D wireframe Torus Knot hero behind typography
  const knotGeo = new THREE.TorusKnotGeometry(2.05, 0.50, 72, 12, 2, 3);
  const knotMat = new THREE.MeshStandardMaterial({
    color: 0x0e3a5c,
    metalness: 0.3,
    roughness: 0.5,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const knot = new THREE.Mesh(knotGeo, knotMat);
  knot.castShadow = false;
  scene.add(knot);

  // Orbiting telemetry particles (InstancedMesh = 1 draw call!)
  const P_CNT = 48;
  const pGeo = new THREE.OctahedronGeometry(0.08, 0);
  const pMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const particles = new THREE.InstancedMesh(pGeo, pMat, P_CNT);
  particles.castShadow = false;
  scene.add(particles);
  const dummy = new THREE.Object3D();

  function rgba(r, g, b, a) {
    const cr = Math.max(0, Math.min(255, Math.round(r)));
    const cg = Math.max(0, Math.min(255, Math.round(g)));
    const cb = Math.max(0, Math.min(255, Math.round(b)));
    const ca = Math.max(0, Math.min(255, Math.round(a * 255)));
    return (((cr << 24) | (cg << 16) | (cb << 8) | ca) >>> 0);
  }
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOutExpo = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const easeOutBack = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

  // Clean horizontal centering helper for system UI font
  function txtCenter(txt, cx, y, size, color, factor) {
    const f = factor || 0.56;
    const estW = txt.length * size * f;
    __arca.hudText(txt, cx - estW * 0.5, y, size, color);
  }

  const ACT_LABELS = [
    'ACT 01 / 04 · NATIVE METAL',
    'ACT 02 / 04 · BUILD PIPELINE',
    'ACT 03 / 04 · VERIFIED METRICS',
    'ACT 04 / 04 · OPEN SOURCE'
  ];
  const CMD = '$ arca build --backend=c -O2 -o build/arca-studio main.arca';

  let simTime = 0;
  let playing = true;
  let lastMs = 0;
  let fpsCount = 0;
  let fpsTimer = 0;
  let fpsShown = 60;

  function drawHud(t) {
    if (!globalThis.__arca || !__arca.hudClear) return;
    __arca.hudClear();
    const w = Math.max(480, __arca.vpWidth());
    const h = Math.max(360, __arca.vpHeight());
    const cx = w * 0.5;
    const cy = h * 0.5;
    const padX = Math.max(28, Math.min(56, w * 0.06));
    const innerW = w - padX * 2;

    const idx = Math.min(3, Math.floor((t % DURATION) / 3));
    const lt = (t % DURATION) % 3;
    const prog = clamp((t % DURATION) / DURATION);

    // Subtle full-screen dark glass scrim for crisp typography legibility
    __arca.hudRect(0, 0, w, h, 0, rgba(7, 8, 13, 0.56), 0);

    // Top chrome rail (discrete font size 11 -> cached once, zero atlas churn!)
    __arca.hudRect(padX, 22, 8, 8, 4, rgba(52, 211, 153, 0.95), 0);
    __arca.hudText(`ARCA STUDIO · V1.2 · ${fpsShown} FPS`, padX + 16, 19, 11, rgba(226, 232, 240, 0.94));
    const actLbl = ACT_LABELS[idx];
    __arca.hudText(actLbl, w - padX - actLbl.length * 6.4, 19, 11, rgba(148, 163, 184, 0.90));
    __arca.hudRect(padX, 40, innerW, 1, 0, rgba(148, 163, 184, 0.24), 0);

    // Bottom progress rail
    __arca.hudRect(padX, h - 22, innerW, 3, 2, rgba(148, 163, 184, 0.20), 0);
    __arca.hudRect(padX, h - 22, innerW * prog, 3, 2, rgba(56, 189, 248, 0.96), 0);

    const pIn = easeOutExpo(clamp(lt / 0.36));
    const pOut = idx < 3 && lt > 2.74 ? 1 - clamp((lt - 2.74) / 0.26) : 1;
    const al = pIn * pOut;
    const yOff = (1 - pIn) * 24;

    if (idx === 0) {
      // ACT 1: Kinetic Hook
      txtCenter('AGENTIC 3D & MOTION WORKSPACE', cx, cy - 92 + yOff, 12, rgba(56, 189, 248, al), 0.58);
      txtCenter('NO WEBKIT.', cx, cy - 60 + yOff, 52, rgba(248, 250, 252, al), 0.62);
      txtCenter('PURE METAL.', cx, cy + 2 + yOff, 52, rgba(167, 139, 250, al), 0.60);
      txtCenter('Three.js + JavaScriptCore + Apple Metal + ArcaMotion', cx, cy + 78 + yOff, 14, rgba(148, 163, 184, al), 0.52);
    } else if (idx === 1) {
      // ACT 2: Clean macOS Terminal Card
      const tw = Math.min(innerW, 680);
      const th = 236;
      const tx = cx - tw * 0.5;
      const ty = cy - th * 0.5 + 10 + yOff;
      txtCenter('FROM SOURCE TO NATIVE BINARY', cx, ty - 32, 12, rgba(56, 189, 248, al), 0.58);
      __arca.hudRect(tx, ty, tw, th, 14, rgba(13, 17, 26, 0.94 * al), rgba(148, 163, 184, 0.28 * al));
      __arca.hudRect(tx, ty, tw, 36, 12, rgba(255, 255, 255, 0.05 * al), 0);
      __arca.hudRect(tx + 18, ty + 13, 10, 10, 5, rgba(239, 68, 68, al), 0);
      __arca.hudRect(tx + 34, ty + 13, 10, 10, 5, rgba(245, 158, 11, al), 0);
      __arca.hudRect(tx + 50, ty + 13, 10, 10, 5, rgba(16, 185, 129, al), 0);
      __arca.hudText('zsh — ProjectArca/arca-studio', tx + 74, ty + 12, 12, rgba(148, 163, 184, al));

      const cp = clamp((lt - 0.12) / 1.05);
      const cur = cp < 1 && Math.floor(t * 6) % 2 === 0 ? '_' : '';
      __arca.hudText(CMD.slice(0, Math.floor(cp * CMD.length)) + cur, tx + 26, ty + 62, 14, rgba(248, 250, 252, al));
      if (lt > 1.30) __arca.hudText('[metal] Apple Metal + JSC + ArcaThree r188 ready', tx + 26, ty + 106, 14, rgba(56, 189, 248, al * easeOutExpo(clamp((lt - 1.30) / 0.25))));
      if (lt > 1.60) __arca.hudText('[vault] 8 native scenes · 43 Skills · 12 models', tx + 26, ty + 140, 14, rgba(226, 232, 240, al * easeOutExpo(clamp((lt - 1.60) / 0.25))));
      if (lt > 1.90) __arca.hudText('[done] build/arca-studio linked (858 KB · 0 MB WebKit)', tx + 26, ty + 174, 14, rgba(52, 211, 153, al * easeOutExpo(clamp((lt - 1.90) / 0.25))));
    } else if (idx === 2) {
      // ACT 3: Real Metrics Cards + Proportional RAM Bars (discrete font sizes: 11, 12, 28, 34!)
      const gridW = Math.min(innerW, 696);
      const gap = 16;
      const cw = (gridW - gap * 2) / 3;
      const ch = 120;
      const sx = cx - gridW * 0.5;
      const cyCard = cy - 86;

      txtCenter('VERIFIED FOOTPRINT · APPLE SILICON', cx, cyCard - 78 + yOff, 12, rgba(56, 189, 248, al), 0.58);
      txtCenter('4× Lighter. Single Native Process.', cx, cyCard - 50 + yOff, 28, rgba(248, 250, 252, al), 0.52);

      const mp = easeOutExpo(clamp((lt - 0.1) / 0.85));
      const cards = [
        { k: 'BINARY SIZE', v: `${Math.round(858 * mp)} KB`, f: 'Zero Electron', col: [56, 189, 248] },
        { k: 'ACTIVE MEMORY', v: `${Math.round(189 * mp)} MB`, f: 'Down from 869 MB', col: [52, 211, 153] },
        { k: 'WEBKIT PROCS', v: '0', f: 'Pure Metal + JSC', col: [167, 139, 250] }
      ];
      for (let i = 0; i < 3; i++) {
        const p = easeOutBack(clamp((lt - (0.05 + i * 0.12)) / 0.36));
        const bx = sx + i * (cw + gap);
        const by = cyCard + (1 - clamp(p)) * 18;
        const c = cards[i];
        __arca.hudRect(bx, by, cw, ch, 14, rgba(16, 22, 36, 0.92 * al), rgba(c.col[0], c.col[1], c.col[2], 0.36 * al));
        __arca.hudText(c.k, bx + 18, by + 18, 11, rgba(148, 163, 184, al));
        __arca.hudText(c.v, bx + 18, by + 44, 34, rgba(c.col[0], c.col[1], c.col[2], al));
        __arca.hudText(c.f, bx + 18, by + 90, 12, rgba(203, 213, 225, al));
      }

      // Proportional RAM bars
      const lblW = 140;
      const valW = 84;
      const barX = sx + lblW;
      const trackW = Math.max(140, gridW - lblW - valW);
      const bp = easeOutExpo(clamp((lt - 0.25) / 0.65));
      const rows = [
        { lbl: 'Arca Studio v1.2', frac: 0.15, txt: '189 MB', col: [52, 211, 153] },
        { lbl: 'Before Leak Fix', frac: 0.67, txt: '869 MB', col: [251, 191, 36] },
        { lbl: 'WKWebView XPC', frac: 1.0, txt: '1,300+ MB', col: [239, 68, 68] }
      ];
      for (let i = 0; i < 3; i++) {
        const ry = cyCard + ch + 30 + i * 36;
        const r = rows[i];
        __arca.hudText(r.lbl, sx, ry + 3, 12, rgba(226, 232, 240, al));
        __arca.hudRect(barX, ry, trackW, 20, 6, rgba(255, 255, 255, 0.08 * al), 0);
        __arca.hudRect(barX, ry, Math.max(6, trackW * r.frac * bp), 20, 6, rgba(r.col[0], r.col[1], r.col[2], 0.96 * al), 0);
        __arca.hudText(r.txt, barX + trackW + 14, ry + 3, 12, rgba(r.col[0], r.col[1], r.col[2], al));
      }
    } else {
      // ACT 4: CTA Lockup
      txtCenter('OPEN SOURCE · BUILT WITH ARCA 0.3.0', cx, cy - 92 + yOff, 12, rgba(56, 189, 248, al), 0.58);
      txtCenter('ARCA STUDIO', cx, cy - 58 + yOff, 52, rgba(248, 250, 252, al), 0.60);
      const chips = ['Metal PBR + Sky', 'CanvasTexture 2D', 'ArcaMotion MP4', 'ACP Multi-Agent'];
      const chipGap = 12;
      const totalChipW = Math.min(innerW, 660);
      const chipW = (totalChipW - chipGap * 3) / 4;
      const chipStart = cx - totalChipW * 0.5;
      for (let i = 0; i < 4; i++) {
        const x0 = chipStart + i * (chipW + chipGap);
        __arca.hudRect(x0, cy + 26 + yOff, chipW, 32, 16, rgba(22, 27, 40, 0.92 * al), rgba(148, 163, 184, 0.30 * al));
        txtCenter(chips[i], x0 + chipW * 0.5, cy + 36 + yOff, 11, rgba(226, 232, 240, al), 0.56);
      }
      const pw = 332;
      __arca.hudRect(cx - pw * 0.5, cy + 80 + yOff, pw, 40, 20, rgba(56, 189, 248, 0.14 * al), rgba(56, 189, 248, 0.58 * al));
      txtCenter('github.com/ProjectArca/arca-studio', cx, cy + 93 + yOff, 13, rgba(224, 242, 254, al), 0.54);
    }
  }

  function applyPose(t) {
    knot.rotation.y = t * 0.45;
    knot.rotation.x = 0.35 + Math.sin(t * 0.4) * 0.18;
    const act = Math.min(3, Math.floor((t % DURATION) / 3));
    if (act === 0) knotMat.color.setHex(0x164e63);
    else if (act === 1) knotMat.color.setHex(0x312e81);
    else if (act === 2) knotMat.color.setHex(0x064e3b);
    else knotMat.color.setHex(0x4c1d95);

    for (let i = 0; i < P_CNT; i++) {
      const a = (i / P_CNT) * Math.PI * 2 + t * (0.22 + (i % 4) * 0.05);
      const r = 3.2 + (i % 5) * 0.65;
      dummy.position.set(Math.cos(a) * r * 1.35, Math.sin(t * 0.7 + i) * 1.9, Math.sin(a) * r * 0.85);
      dummy.rotation.set(t + i, t * 0.6, 0);
      dummy.scale.setScalar(0.75 + 0.5 * Math.sin(t * 2 + i));
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    grid.position.z = (t * 0.8) % 1.0;
    drawHud(t);
  }

  function renderNow() {
    const w = globalThis.__arca ? __arca.vpWidth() : 960;
    const h = globalThis.__arca ? __arca.vpHeight() : 540;
    if (w > 1 && h > 1) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    applyPose(simTime);
    controls.update();
    renderer.render(scene, camera);
  }

  globalThis.__arcaStudio = {
    setPlaying(on) { playing = !!on; lastMs = 0; },
    setTime(sec) { simTime = Math.max(0, Number(sec) || 0) % DURATION; renderNow(); },
    setWireframe(on) { knotMat.wireframe = on !== false; },
    setLighting() {},
    renderNow
  };

  function animate(nowMs) {
    requestAnimationFrame(animate);
    const dt = lastMs > 0 ? Math.max(0.0, Math.min(0.25, (nowMs - lastMs) / 1000)) : 0.016;
    lastMs = nowMs;
    fpsCount++;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      fpsShown = Math.round(fpsCount / fpsTimer);
      fpsCount = 0;
      fpsTimer = 0;
    }
    if (playing) simTime = (simTime + dt) % DURATION;
    renderNow();
  }
  applyPose(0);
  renderNow();
  requestAnimationFrame(animate);
})();
