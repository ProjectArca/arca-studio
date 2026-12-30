// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/studio/artifacts/art_scene3d-single-html-menggunakan-three/current/index.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {


/* ---------- Renderer / Scene / Camera ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0A0B0D);
scene.fog = new THREE.Fog(0x0A0B0D, 30, 70);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(14, 9, 16);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 8;
controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI * 0.72;
controls.target.set(0, 1.5, 0);

/* ---------- Lighting rig (key + rim + fill) ---------- */
const keyLight = new THREE.DirectionalLight(0xFFF4E0, 2.6);
keyLight.position.set(12, 18, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -14;
keyLight.shadow.camera.right = 14;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -14;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 50;
keyLight.shadow.bias = -0.0008;
keyLight.shadow.radius = 4;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x6E8CFF, 0.5);
rimLight.position.set(-10, 6, -12);
scene.add(rimLight);

const hemi = new THREE.HemisphereLight(0x3A4658, 0x1A140E, 0.7);
scene.add(hemi);

/* ---------- Helpers ---------- */
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, flatShading: true, roughness: 0.85, metalness: 0.0, ...opts
});

/* ---------- Island (floating) ---------- */
const island = new THREE.Group();
scene.add(island);

const R = 5;

// Grass top
const grass = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.82, 1.1, 8), mat(0x5E8C4A));
grass.position.y = -0.55;
grass.receiveShadow = true;
grass.castShadow = true;
island.add(grass);

// Rocky underside (inverted cone, tapered irregularly)
const rockGeo = new THREE.ConeGeometry(R * 0.82, 6.5, 8, 3);
{
  const pos = rockGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 2.5 && y > -3.2) {
      pos.setX(i, pos.getX(i) * (0.82 + Math.random() * 0.3));
      pos.setZ(i, pos.getZ(i) * (0.82 + Math.random() * 0.3));
    }
  }
  rockGeo.computeVertexNormals();
}
const rock = new THREE.Mesh(rockGeo, mat(0x6B5B47, { roughness: 0.95 }));
rock.rotation.x = Math.PI;
rock.position.y = -4.3;
rock.castShadow = true;
island.add(rock);

/* ---------- Pond (kolam air biru) ---------- */
const pond = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.12, 10),
  mat(0x3D7E9E, { roughness: 0.15, metalness: 0.1 })
);
pond.position.set(-2.2, 0.03, 2.1);
pond.receiveShadow = true;
island.add(pond);

const pondRim = new THREE.Mesh(
  new THREE.TorusGeometry(1.55, 0.14, 5, 10),
  mat(0x8A8071, { roughness: 1 })
);
pondRim.rotation.x = -Math.PI / 2;
pondRim.position.copy(pond.position).setY(0.05);
pondRim.receiveShadow = true;
island.add(pondRim);

/* ---------- House (rumah kecil + cerobong) ---------- */
const house = new THREE.Group();
house.position.set(1.6, 0, 1.4);
house.rotation.y = -0.5;
island.add(house);

const walls = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.5), mat(0xD9CDB8));
walls.position.y = 0.6;
walls.castShadow = true;
walls.receiveShadow = true;
house.add(walls);

const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 4), mat(0xA8452E));
roof.rotation.y = Math.PI / 4;
roof.position.y = 1.67;
roof.castShadow = true;
house.add(roof);

const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.05), mat(0x5C4632));
door.position.set(0, 0.36, 0.76);
house.add(door);

const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.8, 0.28), mat(0x7A6A5A));
chimney.position.set(0.5, 1.9, -0.3);
chimney.castShadow = true;
house.add(chimney);

// Chimney top world position (smoke origin)
const smokeOrigin = new THREE.Vector3();
chimney.updateWorldMatrix(true, false);
smokeOrigin.setFromMatrixPosition(chimney.matrixWorld);
smokeOrigin.y += 0.55;

/* ---------- Smoke particles ---------- */
const SMOKE_COUNT = 40;
const smokeGeo = new THREE.IcosahedronGeometry(0.14, 0);
const smokeMat = new THREE.MeshStandardMaterial({
  color: 0xB8BCC4, flatShading: true, transparent: true, opacity: 0.55, roughness: 1
});
const smokePuffs = [];
const smokeGroup = new THREE.Group();
scene.add(smokeGroup);
for (let i = 0; i < SMOKE_COUNT; i++) {
  const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
  puff.userData.t = Math.random();          // 0..1 lifecycle
  puff.userData.speed = 0.12 + Math.random() * 0.06;
  puff.userData.drift = new THREE.Vector2(
    (Math.random() - 0.5) * 0.25,
    (Math.random() - 0.5) * 0.25
  );
  smokeGroup.add(puff);
  smokePuffs.push(puff);
  resetPuff(puff, true);
}
function resetPuff(puff, randomizeT = false) {
  puff.userData.t = randomizeT ? Math.random() : 0;
  puff.position.copy(smokeOrigin);
  puff.position.x += puff.userData.drift.x;
  puff.position.z += puff.userData.drift.y;
  puff.scale.setScalar(0.4);
}

/* ---------- Pine trees (pohon pinus) ---------- */
function makePine(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6), mat(0x6E4B2F));
  trunk.position.y = 0.3;
  trunk.castShadow = true;
  tree.add(trunk);
  const tiers = [
    { r: 0.75, h: 0.9, y: 0.95 },
    { r: 0.55, h: 0.8, y: 1.5 },
    { r: 0.36, h: 0.7, y: 2.0 }
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), mat(0x2F5D3A));
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);
  }
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  tree.rotation.y = Math.random() * Math.PI;
  island.add(tree);
}
makePine(-2.8, -1.6, 1.0);
makePine(-1.2, -2.8, 0.8);
makePine(-3.4, 0.2, 0.9);
makePine(3.2, -1.8, 1.1);
makePine(2.4, -2.9, 0.75);

/* ---------- Windmill (kincir angin) ---------- */
const windmill = new THREE.Group();
windmill.position.set(3.0, 0, -0.4);
windmill.rotation.y = -0.9;
island.add(windmill);

const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.6, 6), mat(0xC9BFA8));
tower.position.y = 1.3;
tower.castShadow = true;
tower.receiveShadow = true;
windmill.add(tower);

const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 6), mat(0xA8452E));
cap.position.y = 2.85;
cap.castShadow = true;
windmill.add(cap);

const blades = new THREE.Group();
blades.position.set(0, 2.35, 0.5);
windmill.add(blades);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 6), mat(0x5C4632));
hub.rotation.x = Math.PI / 2;
blades.add(hub);
for (let i = 0; i < 4; i++) {
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 0.04), mat(0xE8E2D4));
  blade.position.set(0, 0.95, 0.1);
  const arm = new THREE.Group();
  arm.rotation.z = (i * Math.PI) / 2;
  arm.add(blade);
  blades.add(arm);
}

/* ---------- Clouds (awan kecil melayang) ---------- */
const clouds = [];
function makeCloud(radius, height, speed, phase) {
  const cloud = new THREE.Group();
  const cloudMat = mat(0xE4E7EC, { roughness: 1, transparent: true, opacity: 0.92 });
  const blobs = 3 + Math.floor(Math.random() * 2);
  for (let i = 0; i < blobs; i++) {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.5 + Math.random() * 0.4, 0),
      cloudMat
    );
    blob.position.set(i * 0.6 - blobs * 0.3, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3);
    blob.scale.y = 0.6;
    cloud.add(blob);
  }
  cloud.userData = { radius, height, speed, phase };
  cloud.castShadow = true;
  scene.add(cloud);
  clouds.push(cloud);
}
makeCloud(9.5, 3.5, 0.10, 0);
makeCloud(11.5, 5.0, 0.07, Math.PI * 0.7);
makeCloud(10.5, -2.0, 0.085, Math.PI * 1.4);
makeCloud(12.5, 1.5, 0.06, Math.PI * 0.35);

/* ---------- Animation loop ---------- */
const clock = new THREE.Clock();
let rafId = 0;

function animate() {
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Island gentle float
  island.position.y = Math.sin(t * 0.6) * 0.18;
  island.rotation.y = Math.sin(t * 0.15) * 0.03;

  // Windmill blades
  blades.rotation.z -= dt * 1.4;

  // Smoke lifecycle
  for (const puff of smokePuffs) {
    puff.userData.t += dt * puff.userData.speed;
    if (puff.userData.t >= 1) { resetPuff(puff); continue; }
    const lt = puff.userData.t;
    puff.position.y = smokeOrigin.y + lt * 2.6;
    puff.position.x = smokeOrigin.x + puff.userData.drift.x * lt * 3;
    puff.position.z = smokeOrigin.z + puff.userData.drift.y * lt * 3;
    puff.scale.setScalar(0.4 + lt * 1.6);
    puff.material.opacity = 0.55 * (1 - lt);
  }

  // Clouds orbit
  for (const cloud of clouds) {
    const { radius, height, speed, phase } = cloud.userData;
    const a = phase + t * speed;
    cloud.position.set(Math.cos(a) * radius, height + Math.sin(t * 0.5 + phase) * 0.3, Math.sin(a) * radius);
    cloud.rotation.y = -a;
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

/* ---------- Resize ---------- */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

/* ---------- Disposal ---------- */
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
