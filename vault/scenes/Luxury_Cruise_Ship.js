// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/3d/luxury-cruise-ship.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {



const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.2, 1200);
camera.position.set(42, 13.5, 48);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4.2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 16;
controls.maxDistance = 135;
controls.maxPolarAngle = Math.PI * 0.485;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;

/* ---------- Sky Dome (Golden Hour Gradient + Sun Glow) ---------- */
const skyUniforms = {
  uSunDir: { value: new THREE.Vector3(-0.75, 0.12, -0.65).normalize() }
};
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;
    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y, -0.1, 1.0);
      vec3 zenith = vec3(0.055, 0.21, 0.36);
      vec3 midSky = vec3(0.18, 0.45, 0.56);
      vec3 horizon = vec3(0.96, 0.66, 0.38);
      vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.22, h));
      col = mix(col, zenith, smoothstep(0.18, 0.78, h));

      float sunAmt = max(dot(dir, uSunDir), 0.0);
      col += vec3(1.0, 0.52, 0.18) * pow(sunAmt, 10.0) * 0.55;
      col += vec3(1.0, 0.85, 0.58) * pow(sunAmt, 96.0) * 1.15;
      col += vec3(1.0, 0.97, 0.90) * smoothstep(0.9992, 0.9997, sunAmt) * 2.5;
      gl_FragColor = vec4(col, 1.0);
    }
  `
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), skyMat));

/* ---------- Lighting ---------- */
const hemi = new THREE.HemisphereLight(0x88c9d8, 0x0b4b55, 0.85);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffcb88, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 220;
sun.shadow.camera.left = -45;
sun.shadow.camera.right = 45;
sun.shadow.camera.top = 35;
sun.shadow.camera.bottom = -35;
sun.shadow.bias = -0.0005;
scene.add(sun);

const bounceLight = new THREE.DirectionalLight(0x16a8b2, 0.75);
bounceLight.position.set(30, -8, 40);
scene.add(bounceLight);

/* ---------- Deep Turquoise Ocean Shader ---------- */
const oceanUniforms = {
  uTime: { value: 0 },
  uSpeed: { value: 18 },
  uSunDir: skyUniforms.uSunDir,
  uCamPos: { value: camera.position }
};

const oceanGeo = new THREE.PlaneGeometry(900, 900, 220, 220);
oceanGeo.rotateX(-Math.PI / 2);

const oceanMat = new THREE.ShaderMaterial({
  uniforms: oceanUniforms,
  vertexShader: `
    uniform float uTime;
    uniform float uSpeed;
    varying vec3 vWorldPos;
    varying float vCrest;

    float wave(vec2 p, vec2 d, float freq, float spd, float amp, float t) {
      return sin(dot(p, d) * freq + t * spd) * amp;
    }

    void main() {
      vec3 pos = position;
      float t = uTime * (0.6 + uSpeed * 0.04);
      vec2 p = pos.xz;
      float h = 0.0;
      h += wave(p, normalize(vec2(1.0, 0.35)), 0.11, 1.4, 0.28, t);
      h += wave(p, normalize(vec2(-0.6, 0.8)), 0.19, 1.9, 0.16, t);
      h += wave(p, normalize(vec2(0.3, -0.95)), 0.33, 2.3, 0.08, t);
      h += wave(p, normalize(vec2(0.85, -0.4)), 0.62, 2.9, 0.04, t);

      // Subtle Kelvin bow wake depression/ridge near ship path (ship sails toward +X)
      float behindBow = 21.0 - p.x;
      if (behindBow > 0.0 && behindBow < 120.0) {
        float wakeAngle = abs(p.y) / (behindBow * 0.26 + 1.2);
        float wakeRing = exp(-pow(wakeAngle - 1.0, 2.0) * 9.0) * exp(-behindBow * 0.018);
        h += wakeRing * 0.42 * clamp(uSpeed / 18.0, 0.0, 1.4);
      }

      pos.y += h;
      vCrest = h;
      vec4 wp = modelMatrix * vec4(pos, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uSpeed;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    varying vec3 vWorldPos;
    varying float vCrest;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.05;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vWorldPos.xz;
      float t = uTime * (0.4 + uSpeed * 0.035);

      float e = 0.25;
      float n0 = fbm(uv * 0.35 + vec2(-t * 0.6, t * 0.2));
      float nx = fbm((uv + vec2(e, 0.0)) * 0.35 + vec2(-t * 0.6, t * 0.2));
      float nz = fbm((uv + vec2(0.0, e)) * 0.35 + vec2(-t * 0.6, t * 0.2));
      float n2 = fbm(uv * 1.4 - vec2(t * 0.9, -t * 0.4));

      vec3 N = normalize(vec3((n0 - nx) * 1.4 + (n2 - 0.5) * 0.18, 1.0, (n0 - nz) * 1.4));
      vec3 V = normalize(uCamPos - vWorldPos);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.2);

      vec3 deepTurq = vec3(0.008, 0.19, 0.24);
      vec3 brightTurq = vec3(0.03, 0.48, 0.52);
      vec3 waterCol = mix(deepTurq, brightTurq, clamp(vCrest * 1.4 + 0.35, 0.0, 1.0));

      // Sky reflection
      vec3 R = reflect(-V, N);
      float skyMix = smoothstep(-0.05, 0.45, R.y);
      vec3 skyRefl = mix(vec3(0.95, 0.64, 0.38), vec3(0.16, 0.44, 0.55), skyMix);
      vec3 col = mix(waterCol, skyRefl, fresnel * 0.85);

      // Dramatic golden-hour sun path reflection
      vec3 H = normalize(uSunDir + V);
      float specWide = pow(max(dot(N, H), 0.0), 36.0);
      float specSharp = pow(max(dot(N, H), 0.0), 360.0);
      col += vec3(1.0, 0.65, 0.25) * specWide * 0.85;
      col += vec3(1.0, 0.94, 0.80) * specSharp * 3.8;

      // White foaming bow & stern wake
      float behindBow = 21.5 - vWorldPos.x;
      float wakeMask = 0.0;
      if (behindBow > 0.0 && behindBow < 95.0) {
        float edge = behindBow * 0.24 + 1.8;
        float dEdge = abs(abs(vWorldPos.z) - edge);
        float vFoam = exp(-dEdge * 1.15) * exp(-behindBow * 0.025);
        float sternFoam = (vWorldPos.x < -19.0) ? exp(-abs(vWorldPos.z) * 0.45) * exp(-( -19.0 - vWorldPos.x) * 0.03) : 0.0;
        wakeMask = clamp((vFoam + sternFoam * 0.95) * (0.55 + n2 * 0.9) * clamp(uSpeed / 14.0, 0.0, 1.2), 0.0, 1.0);
      }
      col = mix(col, vec3(0.93, 0.97, 0.98), wakeMask * 0.85);

      // Horizon atmospheric blend
      float dist = length(vWorldPos.xz - uCamPos.xz);
      float fog = smoothstep(140.0, 440.0, dist);
      col = mix(col, vec3(0.76, 0.60, 0.47), fog * 0.92);

      gl_FragColor = vec4(col, 1.0);
    }
  `
});
const ocean = new THREE.Mesh(oceanGeo, oceanMat);
scene.add(ocean);

/* ---------- Luxury Cruise Ship Construction ---------- */
const ship = new THREE.Group();
scene.add(ship);

const hullWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 });
const navyStripeMat = new THREE.MeshStandardMaterial({ color: 0x0b2538, roughness: 0.3, metalness: 0.2 });
const teakMat = new THREE.MeshStandardMaterial({ color: 0xb78454, roughness: 0.65, metalness: 0.02 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0b2430,
  roughness: 0.06,
  metalness: 0.15,
  reflectivity: 0.95,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05
});
const balconyGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x73c2d1,
  transparent: true,
  opacity: 0.45,
  roughness: 0.08,
  metalness: 0.1,
  clearcoat: 1.0
});
const poolWaterMat = new THREE.MeshPhysicalMaterial({
  color: 0x16d2da,
  emissive: 0x064f5e,
  emissiveIntensity: 0.55,
  roughness: 0.08,
  clearcoat: 1.0
});
const warmLightMat = new THREE.MeshBasicMaterial({ color: 0xffd591 });

// Sculpted lower hull (extruded streamlined ship profile along X: -21 stern to +22 bow)
const hullShape = new THREE.Shape();
hullShape.moveTo(-20.5, -2.9);
hullShape.lineTo(9.5, -3.1);
hullShape.quadraticCurveTo(17.0, -2.9, 22.5, 0);
hullShape.quadraticCurveTo(17.0, 2.9, 9.5, 3.1);
hullShape.lineTo(-20.5, 2.9);
hullShape.quadraticCurveTo(-21.6, 0, -20.5, -2.9);

const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
  depth: 3.1,
  bevelEnabled: true,
  bevelThickness: 0.35,
  bevelSize: 0.22,
  bevelSegments: 4,
  curveSegments: 24
});
hullGeo.rotateX(Math.PI / 2);
const hullMesh = new THREE.Mesh(hullGeo, hullWhiteMat);
hullMesh.position.y = 2.95;
hullMesh.castShadow = true;
hullMesh.receiveShadow = true;
ship.add(hullMesh);

// Dark waterline boot-top stripe
const stripeGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.55, bevelEnabled: false, curveSegments: 24 });
stripeGeo.rotateX(Math.PI / 2);
const stripeMesh = new THREE.Mesh(stripeGeo, navyStripeMat);
stripeMesh.scale.set(1.006, 1, 1.015);
stripeMesh.position.y = 0.48;
ship.add(stripeMesh);

// Foredeck teak terrace & helipad/sun lounge
const foreGeo = new THREE.BoxGeometry(8.5, 0.25, 4.2);
const foreDeck = new THREE.Mesh(foreGeo, teakMat);
foreDeck.position.set(13.5, 3.32, 0);
foreDeck.receiveShadow = true;
ship.add(foreDeck);

// Multi-deck sleek white superstructure with tiered setbacks & continuous glass balcony ribbons
const deckConfigs = [
  { y: 3.45, h: 1.25, xMin: -19.2, xMax: 11.2, w: 6.4 },
  { y: 4.70, h: 1.22, xMin: -18.4, xMax: 10.2, w: 6.2 },
  { y: 5.92, h: 1.20, xMin: -17.4, xMax: 9.2,  w: 5.9 },
  { y: 7.12, h: 1.18, xMin: -16.2, xMax: 8.2,  w: 5.6 },
  { y: 8.30, h: 1.16, xMin: -14.8, xMax: 7.0,  w: 5.2 }
];

deckConfigs.forEach((d, idx) => {
  const len = d.xMax - d.xMin;
  const cx = (d.xMin + d.xMax) / 2;

  // Inner cabin core (dark tinted glass ribbon)
  const core = new THREE.Mesh(new THREE.BoxGeometry(len - 0.5, d.h * 0.72, d.w - 0.55), glassMat);
  core.position.set(cx, d.y + d.h * 0.48, 0);
  ship.add(core);

  // White cantilevered deck slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, d.w), hullWhiteMat);
  slab.position.set(cx, d.y + d.h, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  ship.add(slab);

  // Curved front fairing
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(d.w * 0.49, d.w * 0.5, d.h, 24), hullWhiteMat);
  nose.scale.set(1.25, 1, 1);
  nose.position.set(d.xMax - 0.2, d.y + d.h * 0.5, 0);
  nose.castShadow = true;
  ship.add(nose);

  // Port & Starboard glass balcony balustrades + dividers
  [-1, 1].forEach(side => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len - 1.2, 0.44, 0.06), balconyGlassMat);
    rail.position.set(cx - 0.2, d.y + 0.34, side * (d.w / 2 - 0.05));
    ship.add(rail);

    for (let bx = d.xMin + 1.2; bx < d.xMax - 1.2; bx += 1.65) {
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.42), hullWhiteMat);
      div.position.set(bx, d.y + 0.55, side * (d.w / 2 - 0.22));
      ship.add(div);
    }
  });

  // Subtle warm interior ceiling glow strips
  if (idx % 2 === 0) {
    [-1, 1].forEach(side => {
      const glow = new THREE.Mesh(new THREE.BoxGeometry(len - 2.2, 0.08, 0.06), warmLightMat);
      glow.position.set(cx - 0.2, d.y + d.h - 0.16, side * (d.w / 2 - 0.32));
      ship.add(glow);
    });
  }
});

// Forward panoramic navigation bridge with cantilevered wings
const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 7.6), hullWhiteMat);
bridge.position.set(8.2, 8.9, 0);
bridge.castShadow = true;
ship.add(bridge);

const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.62, 7.2), glassMat);
bridgeGlass.position.set(8.4, 8.98, 0);
ship.add(bridgeGlass);

// Upper Lido Sun Deck (y = 9.46) with Teak Deck, Infinity Pool & Glass Windscreens
const lidoBase = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.22, 4.9), teakMat);
lidoBase.position.set(-4.2, 9.56, 0);
lidoBase.receiveShadow = true;
ship.add(lidoBase);

// Infinity Pool Basin + Glowing Turquoise Water
const poolRim = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 2.8), hullWhiteMat);
poolRim.position.set(-2.2, 9.72, 0);
ship.add(poolRim);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 2.3), poolWaterMat);
poolWater.position.set(-2.2, 9.84, 0);
ship.add(poolWater);

const poolLight = new THREE.PointLight(0x28f0f0, 3.2, 11);
poolLight.position.set(-2.2, 10.3, 0);
ship.add(poolLight);

// Poolside loungers
for (let lx = -5.6; lx <= 1.2; lx += 1.15) {
  [-1.78, 1.78].forEach(lz => {
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.42), hullWhiteMat);
    lounger.position.set(lx, 9.76, lz);
    ship.add(lounger);
  });
}

// Sky Lounge Observation Dome + Sculpted Aerodynamic Funnel
const lounge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 4.0), hullWhiteMat);
lounge.position.set(3.2, 10.22, 0);
lounge.castShadow = true;
ship.add(lounge);

const loungeGlass = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.9, 3.85), glassMat);
loungeGlass.position.set(3.2, 10.25, 0);
ship.add(loungeGlass);

const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 3.2, 20), hullWhiteMat);
funnel.rotation.z = 0.28;
funnel.scale.set(1.5, 1, 0.72);
funnel.position.set(-8.6, 11.1, 0);
funnel.castShadow = true;
ship.add(funnel);

const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.45, 20), navyStripeMat);
funnelCap.rotation.z = 0.28;
funnelCap.scale.set(1.5, 1, 0.72);
funnelCap.position.set(-9.02, 12.6, 0);
ship.add(funnelCap);

// Radar mast
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 3.4, 12), hullWhiteMat);
mast.position.set(4.5, 12.4, 0);
ship.add(mast);

/* ---------- Subtle Sea Spray Particles at Bow ---------- */
const sprayCount = 420;
const sprayPos = new Float32Array(sprayCount * 3);
const sprayVel = [];
for (let i = 0; i < sprayCount; i++) {
  const side = i % 2 === 0 ? 1 : -1;
  sprayPos[i * 3] = 22.0 - Math.random() * 14.0;
  sprayPos[i * 3 + 1] = Math.random() * 1.4;
  sprayPos[i * 3 + 2] = side * (0.4 + Math.random() * 3.2);
  sprayVel.push({
    vx: -(0.12 + Math.random() * 0.22),
    vy: 0.04 + Math.random() * 0.09,
    vz: side * (0.03 + Math.random() * 0.07),
    life: Math.random()
  });
}
const sprayGeo = new THREE.BufferGeometry();
sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const sprayMat = new THREE.PointsMaterial({
  color: 0xf4fbfc,
  size: 0.42,
  transparent: true,
  opacity: 0.55,
  depthWrite: false
});
const spray = new THREE.Points(sprayGeo, sprayMat);
scene.add(spray);

/* ---------- UI & Camera Presets ---------- */
const presets = {
  hero:  { pos: new THREE.Vector3(42, 13.5, 48),  target: new THREE.Vector3(0, 4.2, 0) },
  pool:  { pos: new THREE.Vector3(8, 17.5, 16),   target: new THREE.Vector3(-2.2, 9.6, 0) },
  stern: { pos: new THREE.Vector3(-40, 12.5, 24), target: new THREE.Vector3(-4, 5.0, 0) }
};

let camGoal = null;
document.getElementById('camSeg').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  document.querySelectorAll('#camSeg button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  camGoal = presets[btn.dataset.cam];
});

const sunElevEl = document.getElementById('sunElev');
const sunValEl = document.getElementById('sunVal');
function updateSun() {
  const deg = parseFloat(sunElevEl.value);
  sunValEl.textContent = deg + '°';
  const rad = THREE.MathUtils.degToRad(deg);
  const az = THREE.MathUtils.degToRad(-140);
  const dir = new THREE.Vector3(
    Math.cos(rad) * Math.cos(az),
    Math.sin(rad),
    Math.cos(rad) * Math.sin(az)
  ).normalize();
  skyUniforms.uSunDir.value.copy(dir);
  sun.position.copy(dir).multiplyScalar(95);
}
sunElevEl.addEventListener('input', updateSun);
updateSun();

const speedEl = document.getElementById('speed');
const speedValEl = document.getElementById('speedVal');
speedEl.addEventListener('input', () => {
  const s = parseFloat(speedEl.value);
  speedValEl.textContent = s + ' kt';
  oceanUniforms.uSpeed.value = s;
});

document.getElementById('orbit').addEventListener('change', (e) => {
  controls.autoRotate = e.target.checked;
});

/* ---------- Animation Loop ---------- */
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();
  oceanUniforms.uTime.value = elapsed;
  oceanUniforms.uCamPos.value.copy(camera.position);

  // Subtle realistic pitch & roll on ocean swells
  const spRatio = oceanUniforms.uSpeed.value / 18;
  ship.position.y = Math.sin(elapsed * 1.1) * 0.14;
  ship.rotation.z = Math.sin(elapsed * 0.85) * 0.008;
  ship.rotation.x = Math.cos(elapsed * 0.7) * 0.006;

  // Bow sea spray particle loop
  const arr = sprayGeo.attributes.position.array;
  for (let i = 0; i < sprayCount; i++) {
    const v = sprayVel[i];
    v.life += dt * (0.4 + spRatio * 0.7);
    if (v.life > 1) {
      const side = i % 2 === 0 ? 1 : -1;
      arr[i * 3] = 22.1 - Math.random() * 2.4;
      arr[i * 3 + 1] = 0.15;
      arr[i * 3 + 2] = side * (0.2 + Math.random() * 0.7);
      v.life = 0;
    } else {
      arr[i * 3] += v.vx * (0.3 + spRatio);
      arr[i * 3 + 1] += v.vy - v.life * 0.08;
      arr[i * 3 + 2] += v.vz * (0.4 + spRatio);
    }
  }
  sprayGeo.attributes.position.needsUpdate = true;
  sprayMat.opacity = 0.15 + spRatio * 0.42;

  if (camGoal) {
    camera.position.lerp(camGoal.pos, 0.08);
    controls.target.lerp(camGoal.target, 0.08);
    if (camera.position.distanceTo(camGoal.pos) < 0.25) camGoal = null;
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

})();
