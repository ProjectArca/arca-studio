// Arca Studio Native Three.js Scene (`three@0.188.0` on macOS JavaScriptCore + Apple Metal).
// Zero browser, zero WebKit, zero Web Content process, ~1.4 MB persistent arena!
(function () {
  'use strict';

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090b10);
  scene.fog = new THREE.FogExp2(0x090b10, 0.022);

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 150);
  const controls = new ArcaOrbitControls(camera, renderer.domElement);
  controls.target.x = 0; controls.target.y = 1.15; controls.target.z = 0;
  controls.yaw = 0.72; controls.pitch = 0.34; controls.distance = 8.8;
  controls.update();

  // Studio Lights
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.8);
  sun.position.set(6, 11, 7);
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0x6366f1, 0x18181b, 0.9);
  scene.add(hemi);

  const ptA = new THREE.PointLight(0x38bdf8, 3.8, 16);
  const ptB = new THREE.PointLight(0xf59e0b, 3.2, 16);
  scene.add(ptA, ptB);

  // Ground Plane (CAD Slate)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x12151e, metalness: 0.08, roughness: 0.82 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const group = new THREE.Group();
  scene.add(group);

  let mode = 1;
  let wireframe = false;
  let lighting = 0;
  let signLabel = 'ARCA STUDIO';
  let hero = null;
  let t = 0;

  function clearGroup() {
    while (group.children.length > 0) group.remove(group.children[0]);
    hero = null;
  }

  function applyWire() {
    group.traverse((o) => { if (o.isMesh && o.material) o.material.wireframe = wireframe; });
  }

  function buildScene(m) {
    mode = Number(m) || 1;
    clearGroup();

    const matTi = new THREE.MeshStandardMaterial({ color: 0xd4d8e2, metalness: 0.92, roughness: 0.2 });
    const matInd = new THREE.MeshStandardMaterial({ color: 0x6366f1, metalness: 0.72, roughness: 0.26 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xf5c85c, metalness: 0.94, roughness: 0.18 });
    const matEme = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.35, roughness: 0.42 });

    if (mode === 1) {
      // ThreeJS Design: Metallic Torus Knot + Halo + Pedestal
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.28, 40), matTi);
      ped.position.y = 0.14;
      group.add(ped);
      hero = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.32, 96, 24), matTi);
      hero.position.y = 2.05;
      group.add(hero);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.04, 16, 72), matInd);
      ring.rotation.x = Math.PI / 2.25;
      ring.position.y = 2.05;
      group.add(ring);
    } else if (mode === 3) {
      // ThreeJS 3D Asset: Hard-Surface Turntable Pedestal + Articulated Mech Core
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.24, 36), matInd);
      pl.position.y = 0.12;
      group.add(pl);
      hero = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 0.85), matTi);
      torso.position.y = 1.9;
      hero.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.68), matGold);
      head.position.y = 3.0;
      hero.add(head);
      const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.25, 16), matEme);
      lArm.position.set(-0.98, 1.85, 0);
      hero.add(lArm);
      const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.25, 16), matEme);
      rArm.position.set(0.98, 1.85, 0);
      hero.add(rArm);
      group.add(hero);
    } else {
      // Game Dev / 3D Dev: Multi-platform PBR Arena + Stacked Blocks
      const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.32, 5.2), matTi);
      base.position.y = 0.16;
      group.add(base);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 2.2), matInd);
      upper.position.set(1.5, 1.9, -1.0);
      group.add(upper);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20), matGold);
      sphere.position.set(-1.7, 0.94, 0.4);
      group.add(sphere);
      hero = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.22, 18, 42), matEme);
      hero.position.set(1.5, 2.8, -1.0);
      group.add(hero);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), i % 2 === 0 ? matGold : matInd);
        b.position.set(-2.2 + i * 0.92, 0.7, -1.35);
        group.add(b);
      }
    }
    applyWire();
  }

  function applyLighting(idx) {
    lighting = Number(idx) % 3;
    if (lighting === 0) {
      scene.background.setHex(0x090b10); sun.intensity = 2.8; hemi.intensity = 0.9;
    } else if (lighting === 1) {
      scene.background.setHex(0x161922); sun.intensity = 3.2; hemi.intensity = 1.45;
    } else {
      scene.background.setHex(0x06070a); sun.intensity = 1.9; hemi.intensity = 0.55;
    }
  }

  globalThis.__arcaStudio = {
    setMode(m) { buildScene(m); },
    setWireframe(on) { wireframe = !!on; applyWire(); },
    setLighting(idx) { applyLighting(idx); },
    setSignText(txt) { signLabel = String(txt || 'ARCA STUDIO'); },
    renderNow() {
      const w = globalThis.__arca.vpWidth();
      const h = globalThis.__arca.vpHeight();
      if (w > 1 && h > 1) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
      renderer.render(scene, camera);
    },
  };

  buildScene(1);

  let lastMs = 0;
  function animate(nowMs) {
    requestAnimationFrame(animate);
    const dt = lastMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000)) : 0.016;
    lastMs = nowMs;
    t += dt;

    if (hero) {
      hero.rotation.y += dt * 0.48;
      if (mode === 1) hero.rotation.x += dt * 0.25;
    }
    ptA.position.set(Math.cos(t * 0.8) * 5.2, 3.3, Math.sin(t * 0.8) * 5.2);
    ptB.position.set(Math.cos(-t * 0.6 + 2.0) * 5.0, 2.8, Math.sin(-t * 0.6 + 2.0) * 5.0);

    controls.update();
    globalThis.__arcaStudio.renderNow();
  }
  requestAnimationFrame(animate);
})();
