// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/3d/torus-knot.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {


/* ---------- Renderer / scene / camera ---------- */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0f14);
scene.fog = new THREE.Fog(0x0b0f14, 14, 34);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth/window.innerHeight, 0.1, 100);
camera.position.set(5.2, 3.2, 6.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 20;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;

/* ---------- Lighting (soft studio, 3-point) ---------- */
scene.add(new THREE.HemisphereLight(0x9fd8e8, 0x101820, 0.5));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 7, 4); scene.add(key);
const fill = new THREE.DirectionalLight(0x7fd3ff, 1.0); fill.position.set(-6, 2, 3); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffb27a, 1.6); rim.position.set(0, 3, -7); scene.add(rim);

/* ---------- Floor: subtle reflective-looking grid disc ---------- */
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(16, 72),
  new THREE.MeshStandardMaterial({ color:0x10161c, roughness:0.55, metalness:0.35 })
);
floor.rotation.x = -Math.PI/2; floor.position.y = -2.4; scene.add(floor);
const grid = new THREE.GridHelper(32, 32, 0x1f2a33, 0x162028);
grid.position.y = -2.39; grid.material.transparent = true; grid.material.opacity = 0.6; scene.add(grid);

/* ---------- Torus knot with fluid shader ---------- */
const uniforms = {
  time:      { value: 0 },
  amplitude: { value: 0.25 },
  colorA:    { value: new THREE.Color(0x0f7c86) },
  colorB:    { value: new THREE.Color(0x7ff0e6) },
  colorC:    { value: new THREE.Color(0xff8a5c) },
};
const material = new THREE.MeshStandardMaterial({
  color:0xffffff, roughness:0.22, metalness:0.55, envMapIntensity:1.0,
});
material.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = `
    uniform float time; uniform float amplitude;
    varying float vFlow; varying vec3 vN; varying vec3 vView;
    // cheap 3D noise
    vec3 hash3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6)));
      return fract(sin(p) * 43758.5453) * 2.0 - 1.0; }
    float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(dot(hash3(i+vec3(0,0,0)),f), dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),f.x),
                     mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),f.x),f.y),
                 mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),f.x),
                     mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),f.x),f.y),f.z); }
  ` + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    float t = time;
    // wave traveling along the tube angle (u) plus turbulence
    float wave = sin(position.y * 4.0 + t * 2.2) * 0.5
               + sin(position.x * 3.0 - t * 1.7) * 0.35
               + noise3(position * 2.2 + vec3(0.0, t * 0.9, 0.0)) * 1.2;
    vFlow = wave;
    transformed += normal * wave * amplitude;
    vN = normalize(normalMatrix * normal);
    vView = normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz);
  `);
  shader.fragmentShader = `
    uniform vec3 colorA, colorB, colorC; varying float vFlow; varying vec3 vN; varying vec3 vView;
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    float f = clamp(vFlow * 0.5 + 0.5, 0.0, 1.0);
    vec3 tint = mix(colorA, colorB, f);
    tint = mix(tint, colorC, smoothstep(0.75, 1.0, f) * 0.8);
    float fres = pow(1.0 - max(dot(normalize(vN), normalize(vView)), 0.0), 3.0);
    diffuseColor.rgb *= tint;
    diffuseColor.rgb += fres * 0.35 * mix(colorB, colorC, 0.4);
  `);
};

const geo = new THREE.TorusKnotGeometry(1.6, 0.46, 200, 32, 2, 3);
const knot = new THREE.Mesh(geo, material);
knot.position.y = 0.2;
scene.add(knot);

/* ---------- Controls ---------- */
const speedEl = document.getElementById('speed'), speedVal = document.getElementById('speedVal');
const dispEl = document.getElementById('disp'), dispVal = document.getElementById('dispVal');
const spinEl = document.getElementById('spin');
let speed = 1;
speedEl.addEventListener('input', () => { speed = parseFloat(speedEl.value); speedVal.textContent = speed.toFixed(1) + '×'; });
dispEl.addEventListener('input', () => { uniforms.amplitude.value = parseFloat(dispEl.value); dispVal.textContent = parseFloat(dispEl.value).toFixed(2); });
spinEl.addEventListener('change', () => controls.autoRotate = spinEl.checked);

const palettes = [
  { name:'Lagoon',    a:0x0f7c86, b:0x7ff0e6, c:0xff8a5c },
  { name:'Magma',     a:0x8a1d1d, b:0xffb347, c:0xfff1c1 },
  { name:'Violet',    a:0x3b1f7a, b:0xc084fc, c:0xf0abfc },
  { name:'Acid',      a:0x1f6b2a, b:0xa3e635, c:0xfde68a },
  { name:'Mono',      a:0x1f2933, b:0xcbd5e1, c:0xffffff },
];
const swatches = document.getElementById('swatches');
palettes.forEach((p, i) => {
  const b = document.createElement('button');
  b.title = p.name; b.style.background = '#' + p.b.toString(16).padStart(6,'0');
  if (i === 0) b.classList.add('active');
  b.addEventListener('click', () => {
    uniforms.colorA.value.set(p.a); uniforms.colorB.value.set(p.b); uniforms.colorC.value.set(p.c);
    swatches.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active');
  });
  swatches.appendChild(b);
});

/* ---------- Loop ---------- */
const clock = new THREE.Clock();
let simTime = 0;
function animate(){
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  simTime += dt * speed;
  uniforms.time.value = simTime;
  knot.rotation.y += dt * 0.15 * speed;
  knot.rotation.x = Math.sin(simTime * 0.3) * 0.12;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

})();
