// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/studio/artifacts/art_scene3d-tiger-low-poly-rocky-outcrop/current/index.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {


/* ================= Renderer / Scene / Camera ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x181B20); // dark slate
scene.fog = new THREE.Fog(0x181B20, 22, 48);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(9.5, 4.2, 11.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 6;
controls.maxDistance = 28;
controls.maxPolarAngle = Math.PI * 0.52;
controls.target.set(0, 1.6, 0);

/* ================= Palette (matte clay) ================= */
const C = {
  orange:  0xD9722B,
  orangeD: 0xB85C1E,
  cream:   0xEFE7D6,
  white:   0xF4EFE4,
  black:   0x1A1714,
  nose:    0x2A2320,
  rock:    0x5A5F66,
  rockD:   0x43474D
};

const clay = (color, rough = 0.92) => new THREE.MeshStandardMaterial({
  color, flatShading: true, roughness: rough, metalness: 0.0
});

/* ================= Stripe texture (procedural) ================= */
function stripeTexture(bandColor = '#1A1714', base = '#D9722B', count = 9) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = bandColor;
  for (let i = 0; i < count; i++) {
    const y = (i / count) * 512 + Math.random() * 20;
    ctx.beginPath();
    const w = 14 + Math.random() * 20;
    ctx.moveTo(0, y);
    // wavy band across width
    for (let x = 0; x <= 512; x += 24) {
      ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 16);
    }
    for (let x = 512; x >= 0; x -= 24) {
      ctx.lineTo(x, y + w + Math.sin(x * 0.03 + i + 1) * 16);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.92;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
const bodyStripe = stripeTexture('#1A1714', '#D9722B', 10);
bodyStripe.repeat.set(1.4, 1);

const stripeMat = new THREE.MeshStandardMaterial({
  map: bodyStripe, flatShading: true, roughness: 0.9, metalness: 0.0
});
// subtle fake-SSS via a faint emissive tint on the warm base
stripeMat.emissive = new THREE.Color(0x3a1405);
stripeMat.emissiveIntensity = 0.18;

const orangeMat = clay(C.orange);
const orangeDMat = clay(C.orangeD);
const creamMat = clay(C.cream, 0.85);
const whiteMat = clay(C.white, 0.8);
const blackMat = clay(C.black, 0.85);

/* ================= Tiger group ================= */
const tiger = new THREE.Group();
scene.add(tiger);

// -- TORSO (barrel chest, tapered hips) --
const torsoGeo = new THREE.CylinderGeometry(0.95, 0.72, 2.6, 8, 1);
torsoGeo.rotateZ(Math.PI / 2);       // lay horizontal along X
{
  const pos = torsoGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // flatten belly, raise spine
    const y = pos.getY(i);
    if (y < 0) pos.setY(i, y * 0.8);
  }
  torsoGeo.computeVertexNormals();
}
const torso = new THREE.Mesh(torsoGeo, stripeMat);
torso.position.set(0.1, 1.9, 0);
torso.castShadow = true;
torso.receiveShadow = true;
tiger.add(torso);

// -- CHEST (front muscular bulge) --
const chest = new THREE.Mesh(new THREE.SphereGeometry(0.98, 8, 6), stripeMat);
chest.scale.set(0.85, 1.0, 1.05);
chest.position.set(1.15, 1.95, 0);
chest.castShadow = true;
tiger.add(chest);

// white chest bib
const bib = new THREE.Mesh(new THREE.SphereGeometry(0.6, 7, 5), whiteMat);
bib.scale.set(0.6, 1.0, 0.85);
bib.position.set(1.35, 1.55, 0);
tiger.add(bib);

// -- HIPS / rear --
const hips = new THREE.Mesh(new THREE.SphereGeometry(0.78, 8, 6), stripeMat);
hips.scale.set(0.9, 1.0, 1.0);
hips.position.set(-1.15, 1.9, 0);
hips.castShadow = true;
tiger.add(hips);

// -- NECK --
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 1.0, 7), stripeMat);
neck.position.set(1.85, 2.35, 0);
neck.rotation.z = -0.7;
neck.castShadow = true;
tiger.add(neck);

// -- HEAD --
const head = new THREE.Group();
head.position.set(2.55, 2.75, 0);
head.rotation.z = -0.15;
tiger.add(head);

const skull = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), stripeMat);
skull.scale.set(1.05, 1.0, 0.95);
skull.castShadow = true;
head.add(skull);

// muzzle (white/cream)
const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), whiteMat);
muzzle.scale.set(0.85, 0.7, 0.9);
muzzle.position.set(0.42, -0.18, 0);
muzzle.castShadow = true;
head.add(muzzle);

// cheeks (cream ruff)
for (const z of [-0.42, 0.42]) {
  const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), creamMat);
  ruff.scale.set(0.7, 1.0, 0.6);
  ruff.position.set(0.1, -0.2, z);
  head.add(ruff);
}

// nose
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), clay(C.nose, 0.6));
nose.scale.set(1.1, 0.8, 1.2);
nose.position.set(0.72, -0.05, 0);
head.add(nose);

// ears
for (const z of [-0.34, 0.34]) {
  const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), blackMat);
  ear.position.set(-0.1, 0.55, z);
  ear.rotation.x = z * 0.3;
  ear.castShadow = true;
  head.add(ear);
  const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), creamMat);
  earIn.position.set(-0.06, 0.53, z);
  earIn.rotation.x = z * 0.3;
  head.add(earIn);
}

// eyes
for (const z of [-0.26, 0.26]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), clay(0xE8B84B, 0.4));
  eye.position.set(0.42, 0.16, z);
  head.add(eye);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), blackMat);
  pupil.position.set(0.5, 0.16, z);
  pupil.scale.set(0.6, 1.0, 1.0);
  head.add(pupil);
}

// white brow patches
for (const z of [-0.26, 0.26]) {
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), whiteMat);
  brow.scale.set(0.7, 0.5, 0.9);
  brow.position.set(0.4, 0.34, z);
  head.add(brow);
}

/* ================= LEGS (muscular, faceted) ================= */
function makeLeg(front, zSide) {
  const leg = new THREE.Group();
  const z = zSide * 0.62;
  const x = front ? 1.1 : -1.15;

  // upper (thigh / shoulder)
  const upperGeo = new THREE.CylinderGeometry(front ? 0.34 : 0.44, front ? 0.26 : 0.3, 1.0, 7);
  const upper = new THREE.Mesh(upperGeo, stripeMat);
  upper.position.set(x, 1.55, z);
  upper.rotation.z = front ? 0.05 : -0.12;
  upper.castShadow = true;
  leg.add(upper);

  // lower leg
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.95, 6), orangeMat);
  lower.position.set(x + (front ? 0.02 : -0.05), 0.62, z);
  lower.castShadow = true;
  leg.add(lower);

  // paw (black-ish / cream)
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), front ? whiteMat : creamMat);
  paw.scale.set(1.2, 0.6, 1.0);
  paw.position.set(x + 0.12, 0.16, z);
  paw.castShadow = true;
  leg.add(paw);

  // toe hints
  for (let t = -1; t <= 1; t++) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), whiteMat);
    toe.position.set(x + 0.34, 0.12, z + t * 0.12);
    leg.add(toe);
  }
  return leg;
}
tiger.add(makeLeg(true, 1));
tiger.add(makeLeg(true, -1));
tiger.add(makeLeg(false, 1));
tiger.add(makeLeg(false, -1));

/* ================= TAIL (segmented, striped) ================= */
const tailSegs = 7;
const tail = new THREE.Group();
tail.position.set(-1.75, 2.15, 0);
tiger.add(tail);
let parent = tail;
for (let i = 0; i < tailSegs; i++) {
  const r = 0.2 - i * 0.018;
  const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, 0.42, 6), i % 2 === 0 ? stripeMat : orangeMat);
  seg.position.y = -0.21;
  seg.rotation.z = 0.35 + i * 0.12;    // curve up
  const pivot = new THREE.Group();
  pivot.position.y = i === 0 ? 0 : -0.4;
  pivot.add(seg);
  parent.add(pivot);
  parent = pivot;
}
// white tail tip
const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), whiteMat);
tip.position.y = -0.32;
parent.add(tip);

/* ================= Rocky outcrop ================= */
const rockGroup = new THREE.Group();
rockGroup.position.set(0, -0.9, 0);
scene.add(rockGroup);

function makeRock(sx, sy, sz, x, y, z, rotY = 0) {
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) * (0.85 + Math.random() * 0.3));
    pos.setY(i, pos.getY(i) * (0.8 + Math.random() * 0.3));
    pos.setZ(i, pos.getZ(i) * (0.85 + Math.random() * 0.3));
  }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, clay(Math.random() < 0.5 ? C.rock : C.rockD, 0.95));
  rock.scale.set(sx, sy, sz);
  rock.position.set(x, y, z);
  rock.rotation.y = rotY;
  rock.castShadow = true;
  rock.receiveShadow = true;
  rockGroup.add(rock);
  return rock;
}
// main platform under the paws
makeRock(2.6, 0.9, 1.8, 0.2, 0.1, 0, 0.2);
makeRock(1.4, 0.7, 1.2, -1.6, -0.1, 0.4, 0.6);
makeRock(1.1, 0.6, 1.0, 1.8, -0.05, -0.5, 1.1);
makeRock(0.8, 0.5, 0.8, 0.9, -0.15, 1.3, 0.3);
makeRock(0.9, 0.55, 0.7, -0.9, -0.2, -1.2, 0.9);

// ground plane (soft studio shadow catcher)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.ShadowMaterial({ opacity: 0.42 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.7;
ground.receiveShadow = true;
scene.add(ground);

/* ================= Lighting (dramatic rim + soft key) ================= */
// Key light — warm, from front-upper
const key = new THREE.DirectionalLight(0xFFE9CC, 2.4);
key.position.set(7, 9, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -8;
key.shadow.camera.right = 8;
key.shadow.camera.top = 8;
key.shadow.camera.bottom = -8;
key.shadow.camera.near = 1;
key.shadow.camera.far = 40;
key.shadow.bias = -0.0006;
key.shadow.radius = 5;
scene.add(key);

// Dramatic RIM light — cool, from behind (silhouette edge)
const rim = new THREE.DirectionalLight(0x9FC4E8, 3.2);
rim.position.set(-6, 5, -8);
scene.add(rim);

// Secondary warm rim from opposite back
const rim2 = new THREE.DirectionalLight(0xFFB06A, 1.4);
rim2.position.set(4, 3, -9);
scene.add(rim2);

// Cool fill from below-ish to keep facets readable
const fill = new THREE.HemisphereLight(0x4A5568, 0x1A1512, 0.55);
scene.add(fill);

// subtle amber bounce near ground
const bounce = new THREE.PointLight(0xFF8A3C, 0.5, 12, 2);
bounce.position.set(0, 0.5, 3);
scene.add(bounce);

/* ================= Animation ================= */
const clock = new THREE.Clock();
let rafId = 0;

function animate() {
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // gentle breathing on the torso/chest
  const breath = 1 + Math.sin(t * 1.6) * 0.015;
  chest.scale.set(0.85 * breath, 1.0 * breath, 1.05 * breath);

  // slow majestic tail sway
  tail.rotation.y = Math.sin(t * 0.7) * 0.14;
  tail.rotation.x = Math.sin(t * 0.5) * 0.05;

  // subtle head motion (majestic scan)
  head.rotation.y = Math.sin(t * 0.35) * 0.12;
  head.rotation.x = Math.sin(t * 0.5) * 0.03;

  controls.update();
  renderer.render(scene, camera);
}
animate();

/* ================= Resize ================= */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

/* ================= Disposal ================= */
function dispose() {
  cancelAnimationFrame(rafId);
  window.removeEventListener('resize', onResize);
  controls.dispose();
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
        m.dispose();
      });
    }
  });
  renderer.dispose();
}
window.addEventListener('beforeunload', dispose);

})();
