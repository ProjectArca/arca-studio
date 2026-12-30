// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/studio/artifacts/art_scene3d-kamar-tidur-isometrik-three/current/index.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {




/* ================= Renderer / Scene / Camera ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14161B);
scene.fog = new THREE.Fog(0x14161B, 26, 55);

// Environment map untuk PBR reflections (soft studio ambience)
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
pmrem.dispose();

// Camera sudut isometrik khas (FOV sempit seperti lensa panjang)
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(12.2, 10.0, 12.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 8;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 1.2, 0);

/* ================= Tekstur prosedural (canvas) ================= */
function makeWoodTexture(base = '#8a6b4a', dark = '#6e523a', light = '#9c7b56') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  // serat kayu: garis bergelombang vertikal
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = Math.random() < 0.5 ? dark : light;
    ctx.globalAlpha = 0.12 + Math.random() * 0.18;
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      ctx.lineTo(x + Math.sin(y * 0.02 + i) * 6 + (Math.random() - 0.5) * 4, y);
    }
    ctx.stroke();
  }
  // simpul kayu
  for (let i = 0; i < 4; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = dark;
    for (let r = 3; r < 16; r += 4) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePlasterTexture(base = '#d8d2c4') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  // grain plester halus
  const img = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeFabricTexture(base = '#4a6478') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  // pola tenun: grid sangat halus
  ctx.globalAlpha = 0.08;
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(x, 0, 1, 256);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const woodFloorTex = makeWoodTexture('#9c8465', '#7d6749', '#ab9070');
woodFloorTex.repeat.set(3, 3);
const woodDeskTex = makeWoodTexture('#8a6b4a', '#6e523a', '#9c7b56');
woodDeskTex.repeat.set(1, 1);
const woodBedTex = makeWoodTexture('#6e523a', '#5a4230', '#7d5e42');
woodBedTex.repeat.set(1, 1);
const wallTex = makePlasterTexture('#d8d2c4');
wallTex.repeat.set(2, 1);
const wallSideTex = makePlasterTexture('#cfc8b8');
wallSideTex.repeat.set(2, 1);
const duvetTex = makeFabricTexture('#4a6478');
duvetTex.repeat.set(2, 2);
const pillowTex = makeFabricTexture('#e8e2d4');
pillowTex.repeat.set(2, 1);

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.0, ...opts });
const matWood = (tex, rough = 0.75) => new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0.02 });

/* ================= Ruangan ================= */
const ROOM = 8;
const WALL_H = 4;

const floor = new THREE.Mesh(
  new THREE.BoxGeometry(ROOM, 0.3, ROOM),
  matWood(woodFloorTex, 0.6)
);
floor.position.y = -0.15;
floor.receiveShadow = true;
scene.add(floor);

// Rug (karpet bulu di tengah)
const rug = new THREE.Mesh(
  new THREE.CylinderGeometry(2.2, 2.2, 0.04, 28),
  new THREE.MeshStandardMaterial({ map: makeFabricTexture('#7a6e5c'), roughness: 1 })
);
rug.material.map.repeat.set(4, 4);
rug.position.set(0.4, 0.02, 1.2);
rug.receiveShadow = true;
scene.add(rug);

const wallBack = new THREE.Mesh(
  new THREE.BoxGeometry(ROOM, WALL_H, 0.25),
  new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 })
);
wallBack.position.set(0, WALL_H / 2, -ROOM / 2 - 0.125);
wallBack.receiveShadow = true;
wallBack.castShadow = true;
scene.add(wallBack);

const wallLeft = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, WALL_H, ROOM),
  new THREE.MeshStandardMaterial({ map: wallSideTex, roughness: 0.95 })
);
wallLeft.position.set(-ROOM / 2 - 0.125, WALL_H / 2, 0);
wallLeft.receiveShadow = true;
wallLeft.castShadow = true;
scene.add(wallLeft);

// Plintra
const skirtB = new THREE.Mesh(new THREE.BoxGeometry(ROOM, 0.18, 0.06), mat(0xb5ae9e, { roughness: 0.6 }));
skirtB.position.set(0, 0.09, -ROOM / 2 + 0.03);
scene.add(skirtB);
const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, ROOM), mat(0xb5ae9e, { roughness: 0.6 }));
skirtL.position.set(-ROOM / 2 + 0.03, 0.09, 0);
scene.add(skirtL);

/* ---------- Jendela di dinding belakang + tirai ---------- */
const winGroup = new THREE.Group();
winGroup.position.set(-1.6, 2.1, -ROOM / 2 + 0.02);
scene.add(winGroup);

const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.1, 0.1), mat(0xf0ece2, { roughness: 0.5 }));
winFrame.castShadow = true;
winGroup.add(winFrame);

const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x9fb8cc, roughness: 0.05, metalness: 0, transmission: 0.6,
  thickness: 0.1, transparent: true, opacity: 0.85
});
const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), glassMat);
glass.position.z = 0.06;
winGroup.add(glass);

// crossbars
const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.04), mat(0xf0ece2, { roughness: 0.5 }));
barV.position.z = 0.09;
winGroup.add(barV);
const barH = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.04), mat(0xf0ece2, { roughness: 0.5 }));
barH.position.z = 0.09;
winGroup.add(barH);

// Tirai (dua panel fabric, sedikit melengkung via plane segments)
function makeCurtain(xOffset) {
  const geo = new THREE.PlaneGeometry(0.75, 2.5, 12, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, Math.sin(pos.getX(i) * 14) * 0.06); // lipatan vertikal
  }
  geo.computeVertexNormals();
  const curtain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: makeFabricTexture('#b0a794'), roughness: 1, side: THREE.DoubleSide
  }));
  curtain.position.set(xOffset, -0.1, 0.14);
  curtain.castShadow = true;
  return curtain;
}
winGroup.add(makeCurtain(-1.05));
winGroup.add(makeCurtain(1.05));

// Roda tirai
const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.0, 8), mat(0x3a3a40, { metalness: 0.7, roughness: 0.3 }));
rod.rotation.z = Math.PI / 2;
rod.position.set(0, 1.15, 0.14);
winGroup.add(rod);

/* ---------- Wall art (dua bingkai minimalis) ---------- */
function makeFrame(w, h, artColor) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat(0x2e2a24, { roughness: 0.5 }));
  frame.castShadow = true;
  g.add(frame);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), mat(artColor, { roughness: 0.9 }));
  art.position.z = 0.03;
  g.add(art);
  return g;
}
const art1 = makeFrame(0.9, 1.2, 0x8a94a8);
art1.position.set(2.6, 2.5, -ROOM / 2 + 0.05);
scene.add(art1);
const art2 = makeFrame(0.7, 0.9, 0xa8452e);
art2.position.set(3.5, 2.35, -ROOM / 2 + 0.05);
scene.add(art2);

/* ================= Kasur ================= */
const bed = new THREE.Group();
bed.position.set(-2.3, 0, -2.2);
scene.add(bed);

const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.35, 3.6, 3, 0.04), matWood(woodBedTex, 0.7));
bedFrame.position.y = 0.28;
bedFrame.castShadow = true;
bedFrame.receiveShadow = true;
bed.add(bedFrame);

const mattress = new THREE.Mesh(
  new RoundedBoxGeometry(2.1, 0.32, 3.3, 4, 0.09),
  new THREE.MeshStandardMaterial({ map: pillowTex, roughness: 0.95 })
);
mattress.position.y = 0.62;
mattress.castShadow = true;
mattress.receiveShadow = true;
bed.add(mattress);

// Duvet: box tersegmentasi dengan lipatan noise
const duvetGeo = new THREE.BoxGeometry(2.14, 0.2, 2.1, 16, 2, 16);
{
  const pos = duvetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y > 0) {
      const fold = Math.sin(x * 4.2) * 0.03 + Math.sin(z * 3.1 + x * 2) * 0.035
                 + Math.sin(x * 9 + z * 7) * 0.012;
      pos.setY(i, y + fold);
    }
  }
  duvetGeo.computeVertexNormals();
}
const duvet = new THREE.Mesh(duvetGeo, new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.95 }));
duvet.position.set(0, 0.88, 0.55);
duvet.castShadow = true;
duvet.receiveShadow = true;
bed.add(duvet);

const pillowGeo = new RoundedBoxGeometry(1.5, 0.24, 0.6, 4, 0.1);
{
  const pos = pillowGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, pos.getY(i) * (1 + Math.sin(pos.getX(i) * 5) * 0.1));
  }
  pillowGeo.computeVertexNormals();
}
const pillow = new THREE.Mesh(pillowGeo, new THREE.MeshStandardMaterial({ map: pillowTex, roughness: 0.95 }));
pillow.position.set(0, 0.9, -1.2);
pillow.rotation.y = 0.05;
pillow.castShadow = true;
bed.add(pillow);

const headboard = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.0, 0.12, 3, 0.03), matWood(woodBedTex, 0.7));
headboard.position.set(0, 0.85, -1.82);
headboard.castShadow = true;
bed.add(headboard);

/* ---------- Contact shadow (fake AO) di bawah kasur ---------- */
function makeContactShadow(w, d, opacity = 0.32) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,' + opacity + ')');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.011;
  return m;
}
const bedShadow = makeContactShadow(3.0, 4.2, 0.4);
bedShadow.position.set(-2.3, 0.011, -2.2);
scene.add(bedShadow);

/* ================= Meja belajar ================= */
const desk = new THREE.Group();
desk.position.set(2.2, 0, -3.2);
scene.add(desk);

const deskTop = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.09, 1.3, 3, 0.02), matWood(woodDeskTex, 0.55));
deskTop.position.y = 1.05;
deskTop.castShadow = true;
deskTop.receiveShadow = true;
desk.add(deskTop);

const legMetal = mat(0x2e3138, { metalness: 0.75, roughness: 0.35 });
for (const [lx, lz] of [[-1.35, -0.55], [1.35, -0.55], [-1.35, 0.55], [1.35, 0.55]]) {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 10), legMetal);
  leg.position.set(lx, 0.5, lz);
  leg.castShadow = true;
  desk.add(leg);
}
// brace diagonal samping
const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 8), legMetal);
brace.rotation.z = Math.PI / 2 - 0.5;
brace.position.set(-1.35, 0.5, 0);
brace.rotation.x = 0.7;
desk.add(brace);

const deskShadow = makeContactShadow(3.4, 1.8, 0.3);
deskShadow.position.set(2.2, 0.012, -3.2);
scene.add(deskShadow);

/* ---------- Item di atas meja: keyboard, mug, buku ---------- */
const keyboard = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.03, 0.3, 2, 0.01), mat(0x24262c, { roughness: 0.6 }));
keyboard.position.set(2.15, 1.115, -2.95);
keyboard.rotation.y = 0.08;
keyboard.castShadow = true;
scene.add(keyboard);

const mug = new THREE.Group();
mug.position.set(3.3, 1.1, -3.0);
scene.add(mug);
const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 14), mat(0xa8452e, { roughness: 0.4 }));
mugBody.position.y = 0.06;
mugBody.castShadow = true;
mug.add(mugBody);
const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), mat(0xa8452e, { roughness: 0.4 }));
mugHandle.position.set(0.075, 0.06, 0);
mugHandle.rotation.z = -Math.PI / 2;
mug.add(mugHandle);

const deskBook = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.05, 0.3, 2, 0.008), mat(0x2f5d3a, { roughness: 0.85 }));
deskBook.position.set(1.1, 1.12, -3.35);
deskBook.rotation.y = -0.3;
deskBook.castShadow = true;
scene.add(deskBook);

/* ---------- Kursi ergonomis ---------- */
const chair = new THREE.Group();
chair.position.set(2.2, 0, -1.85);
chair.rotation.y = Math.PI + 0.15;
scene.add(chair);

const seatMat = mat(0x3a3e48, { roughness: 0.9 });
const seat = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.1, 0.65, 3, 0.03), seatMat);
seat.position.y = 0.62;
seat.castShadow = true;
chair.add(seat);
const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.78, 0.09, 3, 0.03), seatMat);
backrest.position.set(0, 1.08, 0.3);
backrest.rotation.x = -0.08;
backrest.castShadow = true;
chair.add(backrest);
const chairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 10), legMetal);
chairPost.position.y = 0.38;
chair.add(chairPost);
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.05), legMetal);
  spoke.position.set(Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17);
  spoke.rotation.y = -a;
  chair.add(spoke);
  const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0x1c1e24, { roughness: 0.4 }));
  wheel.position.set(Math.cos(a) * 0.32, 0.035, Math.sin(a) * 0.32);
  chair.add(wheel);
}
const chairShadow = makeContactShadow(1.0, 1.0, 0.25);
chairShadow.position.set(2.2, 0.013, -1.85);
scene.add(chairShadow);

/* ================= Monitor menyala ================= */
const monitor = new THREE.Group();
monitor.position.set(2.2, 1.1, -3.55);
monitor.rotation.y = 0.12;
scene.add(monitor);

const mBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 14), mat(0x2e3138, { metalness: 0.6, roughness: 0.4 }));
mBase.position.y = 0.015;
monitor.add(mBase);
const mStand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 10), mat(0x2e3138, { metalness: 0.6, roughness: 0.4 }));
mStand.position.y = 0.17;
monitor.add(mStand);

const mBody = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.95, 0.06, 2, 0.015), mat(0x1a1c22, { roughness: 0.45, metalness: 0.3 }));
mBody.position.y = 0.8;
mBody.castShadow = true;
monitor.add(mBody);

// Layar: canvas texture + flicker halus
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 512; screenCanvas.height = 320;
const sctx = screenCanvas.getContext('2d');
function drawScreen(flicker) {
  sctx.fillStyle = '#0e1219';
  sctx.fillRect(0, 0, 512, 320);
  // gradient glow tengah layar
  const g = sctx.createRadialGradient(256, 160, 40, 256, 160, 300);
  g.addColorStop(0, 'rgba(40,58,90,' + 0.5 * flicker + ')');
  g.addColorStop(1, 'rgba(14,18,25,0)');
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 512, 320);
  sctx.fillStyle = 'rgba(140,170,220,' + 0.9 * flicker + ')';
  sctx.font = '600 21px "JetBrains Mono", monospace';
  sctx.fillText('> sistem.stanby_', 28, 56);
  sctx.fillStyle = 'rgba(95,120,165,' + 0.65 * flicker + ')';
  sctx.fillRect(28, 84, 300, 7);
  sctx.fillRect(28, 106, 220, 7);
  sctx.fillRect(28, 128, 260, 7);
  sctx.fillStyle = 'rgba(255,77,0,' + 0.95 * flicker + ')';
  sctx.fillRect(28, 168, 13, 21);
  sctx.fillStyle = 'rgba(85,110,155,' + 0.55 * flicker + ')';
  sctx.fillRect(28, 208, 456, 4);
  sctx.fillRect(28, 228, 380, 4);
  sctx.fillRect(28, 248, 420, 4);
  // scanlines halus
  sctx.globalAlpha = 0.05;
  sctx.fillStyle = '#000';
  for (let y = 0; y < 320; y += 4) sctx.fillRect(0, y, 512, 1);
  sctx.globalAlpha = 1;
}
drawScreen(1);
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.86), screenMat);
screen.position.set(0, 0.8, 0.035);
monitor.add(screen);

const screenLight = new THREE.PointLight(0x7a9cc8, 0.9, 4, 2);
screenLight.position.set(2.2, 1.95, -3.05);
scene.add(screenLight);

/* ================= Rak buku ================= */
const shelf = new THREE.Group();
shelf.position.set(-3.68, 0, 1.6);
shelf.rotation.y = Math.PI / 2;
scene.add(shelf);

const shelfBody = new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.6, 0.45, 2, 0.02), matWood(woodBedTex, 0.7));
shelfBody.position.y = 1.3;
shelfBody.castShadow = true;
shelfBody.receiveShadow = true;
shelf.add(shelfBody);

const BOOK_COLORS = [0xa8452e, 0x4a6478, 0x8a8071, 0x2f5d3a, 0xc9bfa8, 0x5c4632, 0x705840];
for (let row = 0; row < 3; row++) {
  const yBase = 0.55 + row * 0.82;
  const niche = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.6, 0.38), mat(0x241d14, { roughness: 1 }));
  niche.position.set(0, yBase, 0.05);
  shelf.add(niche);
  let x = -0.85;
  while (x < 0.78) {
    const w = 0.08 + Math.random() * 0.07;
    const h = 0.4 + Math.random() * 0.16;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.28),
      mat(BOOK_COLORS[Math.floor(Math.random() * BOOK_COLORS.length)], { roughness: 0.85 })
    );
    book.position.set(x + w / 2, yBase - 0.27 + h / 2, 0.11);
    book.rotation.z = Math.random() < 0.1 ? 0.1 : 0;
    book.castShadow = true;
    shelf.add(book);
    x += w + 0.012;
  }
}
// buku tidur di rak atas
const flatBook = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.06, 0.35, 2, 0.01), mat(0x4a6478, { roughness: 0.85 }));
flatBook.position.set(0.55, 2.44, 0.02);
flatBook.rotation.y = 0.25;
shelf.add(flatBook);

const shelfShadow = makeContactShadow(1.0, 2.6, 0.3);
shelfShadow.position.set(-3.68, 0.014, 1.6);
shelfShadow.rotation.z = Math.PI / 2;
scene.add(shelfShadow);

/* ---------- Tanaman hias di sudut ---------- */
const plant = new THREE.Group();
plant.position.set(3.3, 0, 2.9);
scene.add(plant);

const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 12), mat(0x9c5f3f, { roughness: 0.7 }));
pot.position.y = 0.21;
pot.castShadow = true;
plant.add(pot);
const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12), mat(0x2e241a, { roughness: 1 }));
soil.position.y = 0.42;
plant.add(soil);

const leafMat = mat(0x3a6b42, { roughness: 0.7, side: THREE.DoubleSide });
for (let i = 0; i < 9; i++) {
  const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
  const lean = 0.35 + Math.random() * 0.35;
  const leafGeo = new THREE.PlaneGeometry(0.16, 0.85, 1, 4);
  const pos = leafGeo.attributes.position;
  for (let v = 0; v < pos.count; v++) {
    pos.setZ(v, Math.sin((pos.getY(v) + 0.425) * 2.2) * 0.09);
  }
  leafGeo.computeVertexNormals();
  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.position.set(Math.cos(a) * 0.08, 0.82, Math.sin(a) * 0.08);
  leaf.rotation.set(lean * Math.sin(a), -a + Math.PI / 2, lean * Math.cos(a), 'YXZ');
  leaf.castShadow = true;
  plant.add(leaf);
}
const plantShadow = makeContactShadow(0.8, 0.8, 0.25);
plantShadow.position.set(3.3, 0.015, 2.9);
scene.add(plantShadow);

/* ================= Lampu meja (objek raycast) ================= */
const lampGroup = new THREE.Group();
lampGroup.position.set(1.05, 1.1, -3.45);
scene.add(lampGroup);

const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.05, 14), mat(0x2e3138, { metalness: 0.7, roughness: 0.3 }));
lampBase.position.y = 0.025;
lampGroup.add(lampBase);

const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 10), mat(0x2e3138, { metalness: 0.7, roughness: 0.3 }));
lampStem.position.y = 0.3;
lampStem.rotation.z = 0.22;
lampGroup.add(lampStem);

const lampShadeMat = new THREE.MeshStandardMaterial({
  color: 0xa8452e, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide
});
const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.24, 14, 1, true), lampShadeMat);
lampShade.position.set(0.12, 0.56, 0);
lampShade.rotation.z = -0.45;
lampGroup.add(lampShade);

const bulbMat = new THREE.MeshStandardMaterial({
  color: 0xfff1d0, emissive: 0xffb45c, emissiveIntensity: 0.0, roughness: 0.3
});
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), bulbMat);
bulb.position.set(0.15, 0.49, 0);
lampGroup.add(bulb);

const lampHitTargets = [];
lampGroup.traverse((o) => { if (o.isMesh) lampHitTargets.push(o); });

const lampLight = new THREE.PointLight(0xffb45c, 0.0, 9, 2);
lampLight.position.copy(bulb.position);
lampLight.castShadow = true;
lampLight.shadow.mapSize.set(1024, 1024);
lampLight.shadow.bias = -0.004;
lampGroup.add(lampLight);

/* ================= Lighting rig ================= */
const sunLight = new THREE.DirectionalLight(0xfff2dc, 2.6);
sunLight.position.set(8, 13, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -8;
sunLight.shadow.camera.right = 8;
sunLight.shadow.camera.top = 8;
sunLight.shadow.camera.bottom = -8;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 40;
sunLight.shadow.bias = -0.0006;
sunLight.shadow.radius = 4;
scene.add(sunLight);

const hemi = new THREE.HemisphereLight(0xbfd4e8, 0x6e5b44, 0.55);
scene.add(hemi);

const fillLight = new THREE.DirectionalLight(0x9fb2c8, 0.35);
fillLight.position.set(-6, 5, 8);
scene.add(fillLight);

/* ================= Mode siang/malam ================= */
const DAY = {
  bg: new THREE.Color(0x14161B),
  sun: 2.6, sunColor: new THREE.Color(0xFFF2DC),
  hemi: 0.55, hemiSky: new THREE.Color(0xBFD4E8), hemiGround: new THREE.Color(0x6E5B44),
  fill: 0.35, exposure: 1.05, envInt: 1.0,
  lamp: 0.0, bulbEmissive: 0.0, screenLight: 0.9, shadeEmissive: 0.0
};
const NIGHT = {
  bg: new THREE.Color(0x07080B),
  sun: 0.1, sunColor: new THREE.Color(0x3A4A6E),
  hemi: 0.1, hemiSky: new THREE.Color(0x1C2438), hemiGround: new THREE.Color(0x120E08),
  fill: 0.04, exposure: 0.9, envInt: 0.12,
  lamp: 5.5, bulbEmissive: 2.4, screenLight: 1.5, shadeEmissive: 0.4
};

let nightMode = false;
let lampBlend = 0;
let lampTarget = 0;
const modeLabel = document.getElementById('modeLabel');
const tmpColor = new THREE.Color();

function applyLighting(k) {
  scene.background.copy(DAY.bg).lerp(NIGHT.bg, k);
  scene.fog.color.copy(scene.background);

  sunLight.intensity = THREE.MathUtils.lerp(DAY.sun, NIGHT.sun, k);
  sunLight.color.copy(DAY.sunColor).lerp(NIGHT.sunColor, k);
  hemi.intensity = THREE.MathUtils.lerp(DAY.hemi, NIGHT.hemi, k);
  hemi.color.copy(DAY.hemiSky).lerp(NIGHT.hemiSky, k);
  hemi.groundColor.copy(DAY.hemiGround).lerp(NIGHT.hemiGround, k);
  fillLight.intensity = THREE.MathUtils.lerp(DAY.fill, NIGHT.fill, k);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(DAY.exposure, NIGHT.exposure, k);
  // r160: envMapIntensity per-material (scene.environmentIntensity baru di r163)
  const envI = THREE.MathUtils.lerp(DAY.envInt, NIGHT.envInt, k);
  scene.traverse((obj) => {
    if (obj.isMesh && obj.material && 'envMapIntensity' in obj.material) {
      obj.material.envMapIntensity = envI;
    }
  });

  lampLight.intensity = THREE.MathUtils.lerp(DAY.lamp, NIGHT.lamp, k);
  bulbMat.emissiveIntensity = THREE.MathUtils.lerp(DAY.bulbEmissive, NIGHT.bulbEmissive, k);
  screenLight.intensity = THREE.MathUtils.lerp(DAY.screenLight, NIGHT.screenLight, k);
  lampShade.material.emissive = tmpColor.setHex(0xff9a3c);
  lampShade.material.emissiveIntensity = THREE.MathUtils.lerp(DAY.shadeEmissive, NIGHT.shadeEmissive, k);

  glassMat.emissive = tmpColor.setHex(0x101a2e);
  glassMat.emissiveIntensity = k * 0.6;
}
applyLighting(0);

/* ================= Raycaster ================= */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

function setPointer(e) {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (moved > 6) return;
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(lampHitTargets, false);
  if (hits.length > 0) {
    nightMode = !nightMode;
    lampTarget = nightMode ? 1 : 0;
    modeLabel.textContent = nightMode ? 'MODE: MALAM' : 'MODE: SIANG';
    modeLabel.classList.toggle('night', nightMode);
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(lampHitTargets, false);
  renderer.domElement.classList.toggle('lamp-hover', hits.length > 0);
});

/* ================= Animasi ================= */
const clock = new THREE.Clock();
let rafId = 0;
let flickerAccum = 0;

function animate() {
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // transisi siang ↔ malam (smoothstep ±1.2 detik)
  if (lampBlend !== lampTarget) {
    const dir = Math.sign(lampTarget - lampBlend);
    lampBlend = THREE.MathUtils.clamp(lampBlend + dir * dt * 0.85, 0, 1);
    applyLighting(lampBlend * lampBlend * (3 - 2 * lampBlend));
  }

  // kedip layar halus
  flickerAccum += dt;
  const flicker = 0.9 + Math.sin(clock.elapsedTime * 11) * 0.04
                + Math.sin(clock.elapsedTime * 23.7) * 0.03;
  if (flickerAccum > 0.12) {
    flickerAccum = 0;
    drawScreen(flicker);
    screenTex.needsUpdate = true;
  }
  screenLight.intensity = THREE.MathUtils.lerp(DAY.screenLight, NIGHT.screenLight, lampBlend)
                        * (0.92 + (flicker - 0.9) * 1.5);

  // dedaunan tanaman bergoyang sangat halus
  plant.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.012;

  controls.update();
  renderer.render(scene, camera);
}
animate();

/* ================= Resize & Disposal ================= */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

function dispose() {
  cancelAnimationFrame(rafId);
  window.removeEventListener('resize', onResize);
  controls.dispose();
  screenTex.dispose();
  envTex.dispose();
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
