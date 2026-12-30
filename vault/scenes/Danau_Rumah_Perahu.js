// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/3d/danau-rumah-perahu.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {


/* ---------- Renderer / scene / camera ---------- */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe0ea, 60, 160);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth/window.innerHeight, 0.1, 400);
camera.position.set(-15.5, 11, 30.5); // 3/4 view from the −x/+z side: island centre-right, dock + boat front-right, HUD over the sky on the left

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-3, 2.5, 1.5); // subject sits right of centre: HUD + panel own the left column
controls.enableDamping = true; controls.dampingFactor = 0.06;
controls.minDistance = 12; controls.maxDistance = 90;
controls.maxPolarAngle = 1.5;
controls.autoRotate = true; controls.autoRotateSpeed = 0.4;

/* ---------- Lights ---------- */
const hemi = new THREE.HemisphereLight(0xcfe9f3, 0x3d6b4a, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 5; sun.shadow.camera.far = 120;
sun.shadow.camera.left = -40; sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
sun.shadow.bias = -0.0006;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fd8e8, 0.5); fill.position.set(-20, 12, 28); scene.add(fill); // soft fill from the camera's side so shaded faces stay readable

/* ---------- Sky dome ---------- */
const skyU = {
  top: { value: new THREE.Color(0x5aa9d6) }, bottom: { value: new THREE.Color(0xd8eef5) },
  sunDir: { value: new THREE.Vector3(0.5, 0.6, 0.3).normalize() }, sunColor: { value: new THREE.Color(0xfff1c9) },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite:false, fog:false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform vec3 top, bottom, sunDir, sunColor; varying vec3 vD;
    void main(){
      float h = clamp(vD.y, 0.0, 1.0);
      vec3 c = mix(bottom, top, pow(h, 0.6));
      float d = max(dot(normalize(vD), sunDir), 0.0);
      c += sunColor * pow(d, 6.0) * 0.35;
      c += sunColor * pow(d, 300.0) * 1.8;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
scene.add(sky);

/* ---------- Clouds (low-poly puffs) ---------- */
const cloudMat = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:1, flatShading:true });
const clouds = new THREE.Group();
for (let i=0;i<9;i++){
  const g = new THREE.Group();
  const n = 3 + Math.floor(Math.random()*3);
  for (let j=0;j<n;j++){
    const s = 1.4 + Math.random()*1.6;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), cloudMat);
    m.position.set((j - n/2) * 1.6, Math.random()*0.6, (Math.random()-0.5)*1.5); g.add(m);
  }
  const a = Math.random()*Math.PI*2, r = 50 + Math.random()*40;
  g.position.set(Math.cos(a)*r, 22 + Math.random()*12, Math.sin(a)*r);
  g.userData.speed = 0.3 + Math.random()*0.4;
  clouds.add(g);
}
scene.add(clouds);

/* ---------- Lake water ---------- */
const waterU = {
  time: { value: 0 }, amp: { value: 0.5 },
  deep: { value: new THREE.Color(0x1c6f86) }, shallow: { value: new THREE.Color(0x5cc6c9) },
  sky: { value: new THREE.Color(0xcfe9f3) }, sunDir: { value: skyU.sunDir.value }, sunColor: { value: skyU.sunColor.value },
  fogColor: { value: scene.fog.color }, fogNear: { value: scene.fog.near }, fogFar: { value: scene.fog.far },
};
const waterGeo = new THREE.PlaneGeometry(240, 240, 180, 180); waterGeo.rotateX(-Math.PI/2);
const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
  uniforms: waterU, fog:false,
  vertexShader: `
    uniform float time, amp; varying vec3 vN; varying vec3 vW; varying float vH;
    float w(vec2 p){ float t = time;
      return sin(p.x*0.35 + t*1.1)*0.12 + sin(p.y*0.3 - t*0.9)*0.1 + sin((p.x+p.y)*0.6 + t*1.6)*0.06; }
    void main(){
      vec3 p = position; float h = w(p.xz) * amp; p.y += h; vH = h;
      float e = 0.5;
      vN = normalize(vec3((w(p.xz - vec2(e,0.)) - w(p.xz + vec2(e,0.))) * amp, 2.0*e, (w(p.xz - vec2(0.,e)) - w(p.xz + vec2(0.,e))) * amp));
      vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `
    uniform vec3 deep, shallow, sky, sunDir, sunColor, fogColor; uniform float fogNear, fogFar;
    varying vec3 vN; varying vec3 vW; varying float vH;
    void main(){
      vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      vec3 c = mix(deep, shallow, clamp(0.5 + vH*2.5, 0.0, 1.0));
      c = mix(c, sky, fres * 0.6);
      vec3 H = normalize(sunDir + V); float s = max(dot(N, H), 0.0);
      c += sunColor * pow(s, 180.0) * 1.6 + sunColor * pow(s, 20.0) * 0.15;
      float d = length(cameraPosition - vW);
      c = mix(c, fogColor, smoothstep(fogNear, fogFar, d));
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
scene.add(water);

/* ---------- Materials ---------- */
const M = {
  wood:      new THREE.MeshStandardMaterial({ color:0x8a5a33, roughness:0.85, flatShading:true }),
  woodDark:  new THREE.MeshStandardMaterial({ color:0x5e3a1e, roughness:0.9,  flatShading:true }),
  wall:      new THREE.MeshStandardMaterial({ color:0xf3e7cf, roughness:0.9,  flatShading:true }),
  roof:      new THREE.MeshStandardMaterial({ color:0xb8472f, roughness:0.8,  flatShading:true }),
  roofTrim:  new THREE.MeshStandardMaterial({ color:0x7a2b1c, roughness:0.8,  flatShading:true }),
  glass:     new THREE.MeshStandardMaterial({ color:0x8fd3e6, roughness:0.2, metalness:0.1, emissive:0xffc477, emissiveIntensity:0.25 }),
  grass:     new THREE.MeshStandardMaterial({ color:0x5faa4a, roughness:1, flatShading:true }),
  grassDark: new THREE.MeshStandardMaterial({ color:0x3f7f37, roughness:1, flatShading:true }),
  sand:      new THREE.MeshStandardMaterial({ color:0xd9c08c, roughness:1, flatShading:true }),
  stone:     new THREE.MeshStandardMaterial({ color:0x8e9490, roughness:1, flatShading:true }),
  trunk:     new THREE.MeshStandardMaterial({ color:0x6b4426, roughness:1, flatShading:true }),
  leaf1:     new THREE.MeshStandardMaterial({ color:0x3e8f45, roughness:1, flatShading:true }),
  leaf2:     new THREE.MeshStandardMaterial({ color:0x62b557, roughness:1, flatShading:true }),
  leaf3:     new THREE.MeshStandardMaterial({ color:0x2f7a3a, roughness:1, flatShading:true }),
  mountain:  new THREE.MeshStandardMaterial({ color:0x6f8f7a, roughness:1, flatShading:true }),
  mountain2: new THREE.MeshStandardMaterial({ color:0x8aa99a, roughness:1, flatShading:true }),
  lantern:   new THREE.MeshStandardMaterial({ color:0xffd37a, emissive:0xffa838, emissiveIntensity:1.2 }),
};
function mesh(geo, mat, x=0, y=0, z=0, parent=scene, shadow=true){
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow){ m.castShadow = true; m.receiveShadow = true; }
  parent.add(m); return m;
}

/* ---------- Island ---------- */
const island = new THREE.Group();
const base = mesh(new THREE.CylinderGeometry(9, 11, 1.6, 12), M.sand, 0, -0.5, 0, island);
const top = mesh(new THREE.CylinderGeometry(8.4, 9, 0.7, 12), M.grass, 0, 0.65, 0, island);
// scattered rocks
for (let i=0;i<10;i++){ const a = Math.random()*Math.PI*2, r = 8.7 + Math.random()*0.8;
  const x = Math.cos(a)*r, z = Math.sin(a)*r;
  if (Math.abs(0.939*x - 0.344*z) < 1.7) continue; // the dock runs radially along bearing 1.22: keep its footprint clear
  const y = (r < 9 ? 1.0 - 0.7*(r - 8.4)/0.6 : 0.3 - 0.8*(r - 9)) + 0.1; // sit on the bank slope
  mesh(new THREE.DodecahedronGeometry(0.35 + Math.random()*0.5, 0), M.stone, x, y, z, island); }
scene.add(island);

/* ---------- Trees ---------- */
function tree(x, z, s=1){
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.18*s, 0.24*s, 1.4*s, 6), M.trunk, 0, 0.7*s, 0, g);
  const mats = [M.leaf1, M.leaf2, M.leaf3];
  for (let i=0;i<3;i++){
    const r = (1.5 - i*0.38) * s;
    mesh(new THREE.ConeGeometry(r, 1.3*s, 7), mats[i % 3], 0, (1.5 + i*0.85) * s, 0, g);
  }
  g.position.set(x, 1.0, z); g.rotation.y = Math.random()*Math.PI; island.add(g); return g;
}
tree(-5.6, -3.4, 1.2); tree(-3.5, 4.5, 0.9); tree(5.5, -4.5, 1.0); tree(6, 3, 0.75); tree(2.5, -6, 0.8);

/* ---------- Stilt house ---------- */
const house = new THREE.Group();
const HW = 5.2, HD = 4.2, HF = 1.6; // width, depth, floor height
for (const sx of [-1, 1]) for (const sz of [-1, 1])
  mesh(new THREE.CylinderGeometry(0.16, 0.2, HF + 0.4, 6), M.woodDark, sx*(HW/2 - 0.3), (HF + 0.4)/2 - 0.2, sz*(HD/2 - 0.3), house);
mesh(new THREE.BoxGeometry(HW + 0.6, 0.25, HD + 0.6), M.wood, 0, HF, 0, house);            // platform
mesh(new THREE.BoxGeometry(HW, 2.6, HD), M.wall, 0, HF + 1.42, 0, house);                   // body
// roof: two slanted planes + ridge
const roofL = mesh(new THREE.BoxGeometry(HW + 1.2, 0.22, HD*0.68), M.roof, 0, HF + 3.5, -HD*0.31, house); roofL.rotation.x = -0.52; // −z plane: inner edge up at the ridge, outer eave down
const roofR = mesh(new THREE.BoxGeometry(HW + 1.2, 0.22, HD*0.68), M.roof, 0, HF + 3.5,  HD*0.31, house); roofR.rotation.x = 0.52;
mesh(new THREE.CylinderGeometry(0.14, 0.14, HW + 1.2, 6), M.roofTrim, 0, HF + 4.35, 0, house).rotation.z = Math.PI/2;
// gable triangles
const gable = new THREE.Shape(); gable.moveTo(-HD/2, 0); gable.lineTo(HD/2, 0); gable.lineTo(0, 1.5); gable.closePath(); // apex tucks into the ridge beam, no slit under the roof
const gableGeo = new THREE.ExtrudeGeometry(gable, { depth: 0.15, bevelEnabled:false });
mesh(gableGeo, M.wall, -HW/2 - 0.08, HF + 2.72, 0, house).rotation.y = Math.PI/2;
mesh(gableGeo, M.wall,  HW/2 - 0.08, HF + 2.72, 0, house).rotation.y = Math.PI/2;
// door + windows
mesh(new THREE.BoxGeometry(0.9, 1.7, 0.1), M.woodDark, 0.8, HF + 0.98, HD/2 + 0.02, house);
for (const x of [-1.5, 2.0]) {
  mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), M.woodDark, x, HF + 1.7, HD/2 + 0.01, house);
  mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), M.glass, x, HF + 1.7, HD/2 + 0.04, house);
}
for (const s of [-1, 1]) { // a window on both end walls (the −x one faces the default camera)
  mesh(new THREE.BoxGeometry(0.08, 1.1, 1.1), M.woodDark, s*(HW/2 + 0.01), HF + 1.7, 0, house);
  mesh(new THREE.BoxGeometry(0.1, 0.9, 0.9), M.glass, s*(HW/2 + 0.04), HF + 1.7, 0, house);
}
// porch + railing + steps
mesh(new THREE.BoxGeometry(HW + 0.6, 0.12, 1.4), M.wood, 0, HF + 0.18, HD/2 + 1.0, house);
for (const x of [-2.4, -1.8, -1.2, -0.6, 1.6, 2.1, 2.6]) mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), M.woodDark, x, HF + 0.54, HD/2 + 1.65, house);
mesh(new THREE.BoxGeometry(2.5, 0.06, 0.06), M.woodDark, -1.2, HF + 0.84, HD/2 + 1.65, house);
mesh(new THREE.BoxGeometry(1.1, 0.06, 0.06), M.woodDark, 2.1, HF + 0.84, HD/2 + 1.65, house);
for (let i=0;i<6;i++) mesh(new THREE.BoxGeometry(1.2, 0.3, 0.36), M.wood, 0.8, HF - 0.21 - 0.3*i, HD/2 + 1.88 + 0.36*i, house); // steps down to the grass
// lantern by the door
mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), M.lantern, -0.3, HF + 2.05, HD/2 + 0.12, house, false); // between door and left window
house.position.set(-1, 1.0, -0.5); house.rotation.y = 0.35;
scene.add(house);
const lanternLight = new THREE.PointLight(0xffb45a, 0.8, 14, 2); house.add(lanternLight); lanternLight.position.set(-0.3, HF + 2.15, HD/2 + 0.4);

/* ---------- Dock + Boat ---------- */
const dock = new THREE.Group();
mesh(new THREE.BoxGeometry(1.6, 0.14, 7.5), M.wood, 0, 0.93, 0, dock);
for (const z of [-3.2, -1, 1.2, 3.2]) for (const x of [-0.6, 0.6]) {
  const ph = z < 0 ? 1.7 : 4; // the lakebed drops away past the bank, so the outer piles run longer
  mesh(new THREE.CylinderGeometry(0.1, 0.12, ph, 6), M.woodDark, x, 0.85 - ph/2, z, dock);
}
mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), M.woodDark, 0.6, 1.55, 3.4, dock);
mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), M.lantern, 0.6, 2.2, 3.4, dock, false);
dock.position.set(3.34, 0, 9.16); dock.rotation.y = 0.35; // runs radially from the grass (r=6) out over the water (r=13.5)
scene.add(dock);

const boatRoot = new THREE.Group(); // heading + position
const boat = new THREE.Group(); boatRoot.add(boat); // pitch/roll only, so the tilt follows the boat's own axes
// hull from an extruded boat shape (plan view), tapered ends
const hullShape = new THREE.Shape();
hullShape.moveTo(-2.2, 0); hullShape.quadraticCurveTo(-1.4, 0.9, 0.6, 0.9);
hullShape.quadraticCurveTo(1.9, 0.8, 2.4, 0); hullShape.quadraticCurveTo(1.9, -0.8, 0.6, -0.9);
hullShape.quadraticCurveTo(-1.4, -0.9, -2.2, 0);
// matching inner outline as a hole = a real hollow shell instead of a solid slab
const innerShape = new THREE.Shape();
innerShape.moveTo(-1.7, 0); innerShape.quadraticCurveTo(-1.1, 0.58, 0.6, 0.58);
innerShape.quadraticCurveTo(1.6, 0.5, 1.95, 0); innerShape.quadraticCurveTo(1.6, -0.5, 0.6, -0.58);
innerShape.quadraticCurveTo(-1.1, -0.58, -1.7, 0);
hullShape.holes.push(innerShape);
// hull is 0.7 tall and floats with a 0.3 draft, so the floor (0.4–0.5) stays above the waterline
const HULL_H = 0.7, DRAFT = 0.3;
const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: HULL_H, bevelEnabled: false, curveSegments: 12 });
hullGeo.rotateX(-Math.PI/2);
mesh(hullGeo, M.wood, 0, 0, 0, boat);
const floorGeo = new THREE.ExtrudeGeometry(innerShape, { depth: 0.1, bevelEnabled: false, curveSegments: 12 });
floorGeo.rotateX(-Math.PI/2);
mesh(floorGeo, M.woodDark, 0, 0.4, 0, boat);
for (const x of [-0.8, 0.7]) mesh(new THREE.BoxGeometry(0.3, 0.08, 1.0), M.woodDark, x, 0.56, 0, boat); // low bench seats on the floor (floor top = 0.5)
// oar resting on the gunwale
const oar1 = mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 5), M.woodDark, 0.2, HULL_H + 0.04, 0.72, boat); oar1.rotation.z = Math.PI/2; oar1.rotation.y = 0.3;
// little lantern on the solid bow deck
mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), M.lantern, 2.1, HULL_H + 0.11, 0, boat, false);
const boatLight = new THREE.PointLight(0xffb45a, 0.5, 8, 2); boatLight.position.set(2.1, HULL_H + 0.3, 0); boat.add(boatLight);
// moored alongside the outer end of the dock (0.2 gap), parallel to it, bow pointing away from the island
boatRoot.position.set(5.90, -DRAFT, 10.62); boatRoot.rotation.y = -1.22;
scene.add(boatRoot);
// mooring rope: dock-post top -> bow; the bow end is refreshed every frame because the boat rides the waves
const ropeStart = new THREE.Vector3(5.07, 1.4, 12.15), ropeEnd = new THREE.Vector3();
const rope = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), M.woodDark, 0, 0, 0, scene, false);
const ropeBowLocal = new THREE.Vector3(2.2, HULL_H, 0), upY = new THREE.Vector3(0, 1, 0); // tied at the top of the solid bow deck
function updateRope(){
  boatRoot.updateMatrixWorld(true);
  boat.localToWorld(ropeEnd.copy(ropeBowLocal));
  rope.position.copy(ropeStart).add(ropeEnd).multiplyScalar(0.5);
  rope.scale.y = Math.max(ropeStart.distanceTo(ropeEnd), 0.001);
  rope.quaternion.setFromUnitVectors(upY, ropeEnd.clone().sub(ropeStart).normalize());
}

/* ---------- Shoreline hills + distant mountains ---------- */
function hill(x, z, r, h, mat){
  const m = mesh(new THREE.ConeGeometry(r, h, 7), mat, x, h/2 - 1.5, z); m.rotation.y = Math.random()*Math.PI; return m;
}
hill(-45, -30, 16, 9, M.grassDark); hill(-30, -48, 14, 7, M.grassDark); hill(40, -42, 18, 10, M.grassDark);
hill(52, 20, 15, 8, M.grassDark); hill(-50, 25, 13, 7, M.grassDark);
hill(-90, -70, 30, 26, M.mountain); hill(-50, -110, 34, 34, M.mountain); hill(20, -120, 40, 40, M.mountain2);
hill(90, -80, 32, 30, M.mountain2); hill(120, 10, 30, 26, M.mountain); hill(-120, 20, 28, 24, M.mountain2);
// a few trees on near hills
[[-40,-24,2.1],[-32,-44,2.0],[42,-36,3.9],[46,16,1.8]].forEach(([x,z,y]) => { const t = tree(x, z, 1.5); island.remove(t); t.position.y = y; scene.add(t); }); // y = hill-slope height at that spot, sunk slightly so no trunk floats

/* ---------- Lilies on the water ---------- */
const lilies = [];
for (let i=0;i<18;i++){
  const a = Math.random()*Math.PI*2;
  const r = 16 + Math.random()*8; // outside the dock (ends at r=13.5) and the moored boat (bow tip at r≈14.6)
  const l = mesh(new THREE.CircleGeometry(0.35 + Math.random()*0.3, 7), M.leaf2, Math.cos(a)*r, 0.03, Math.sin(a)*r, scene, false);
  l.rotation.x = -Math.PI/2; lilies.push(l);
}

/* ---------- Time-of-day presets ---------- */
const presets = {
  '0.25': { label:'Siang', skyTop:0x5aa9d6, skyBot:0xd8eef5, sunPos:[40,50,24], sunCol:0xfff1d6, sunInt:2.6, hemiSky:0xcfe9f3, hemiGnd:0x3d6b4a, fog:0xbfe0ea, exp:1.05, deep:0x1c6f86, shallow:0x5cc6c9, lamp:0.4, fill:0.5 },
  '0.42': { label:'Sore', skyTop:0x6a93c4, skyBot:0xf6d6a8, sunPos:[50,22,10], sunCol:0xffc98a, sunInt:2.4, hemiSky:0xf0d6c0, hemiGnd:0x4a6a3a, fog:0xe7cdae, exp:1.0, deep:0x2a5f7a, shallow:0x7fbfb5, lamp:0.9, fill:0.5 },
  '0.5':  { label:'Senja', skyTop:0x2b3a6b, skyBot:0xf08a5d, sunPos:[20,16,-51], sunCol:0xff9a5a, sunInt:1.6, hemiSky:0xd99a7a, hemiGnd:0x2a3a2a, fog:0xd08f7a, exp:0.95, deep:0x1a3a55, shallow:0x4a7a90, lamp:1.6, fill:0.9 }, // low sun dead-centre behind the ridge: visible disc, backlit scene
};
const timeVal = document.getElementById('timeVal');
function applyTime(key){
  const p = presets[key];
  skyU.top.value.set(p.skyTop); skyU.bottom.value.set(p.skyBot);
  skyU.sunColor.value.set(p.sunCol); skyU.sunDir.value.set(...p.sunPos).normalize();
  sun.color.set(p.sunCol); sun.intensity = p.sunInt; sun.position.set(...p.sunPos);
  fill.intensity = p.fill;
  hemi.color.set(p.hemiSky); hemi.groundColor.set(p.hemiGnd);
  scene.fog.color.set(p.fog); waterU.fogColor.value.set(p.fog);
  renderer.toneMappingExposure = p.exp;
  waterU.deep.value.set(p.deep); waterU.shallow.value.set(p.shallow);
  lanternLight.intensity = p.lamp; boatLight.intensity = p.lamp * 0.6;
  M.lantern.emissiveIntensity = 0.6 + p.lamp;
  timeVal.textContent = key === '0.25' ? '12:00' : key === '0.42' ? '16:30' : '18:15';
  document.querySelectorAll('#panel .seg button').forEach(b => b.classList.toggle('active', b.dataset.t === key));
}
document.querySelectorAll('#panel .seg button').forEach(b => b.addEventListener('click', () => applyTime(b.dataset.t)));

const waveEl = document.getElementById('wave'), waveVal = document.getElementById('waveVal');
waveEl.addEventListener('input', () => { waterU.amp.value = parseFloat(waveEl.value); waveVal.textContent = parseFloat(waveEl.value).toFixed(2); });
document.getElementById('spin').addEventListener('change', e => controls.autoRotate = e.target.checked);

applyTime('0.42');

/* ---------- Loop ---------- */
const clock = new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  waterU.time.value = t;
  // the boat and the lilies ride the same wave function as the water vertex shader (w()), so they never clip the surface
  const amp = waterU.amp.value;
  const wave = (x, z) => (Math.sin(x*0.35 + t*1.1)*0.12 + Math.sin(z*0.3 - t*0.9)*0.1 + Math.sin((x + z)*0.6 + t*1.6)*0.06) * amp;
  const bx = boatRoot.position.x, bz = boatRoot.position.z, ry = boatRoot.rotation.y;
  const hx = Math.cos(ry), hz = -Math.sin(ry); // boat's forward axis in world xz
  const sx = Math.sin(ry), sz = Math.cos(ry);  // boat's +z axis in world xz
  boatRoot.position.y = wave(bx, bz) - DRAFT;
  boat.rotation.z = Math.atan2(wave(bx + hx*2.2, bz + hz*2.2) - wave(bx - hx*2.2, bz - hz*2.2), 4.4); // pitch: bow rises with the water
  boat.rotation.x = -Math.atan2(wave(bx + sx*0.8, bz + sz*0.8) - wave(bx - sx*0.8, bz - sz*0.8), 1.6); // roll
  updateRope();
  lilies.forEach(l => l.position.y = wave(l.position.x, l.position.z) + 0.03);
  clouds.children.forEach(c => { c.position.x += c.userData.speed * dt; if (c.position.x > 100) c.position.x = -100; });
  lanternLight.intensity = presets[document.querySelector('#panel .seg button.active').dataset.t].lamp * (0.9 + Math.sin(t*6)*0.08);
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

})();
