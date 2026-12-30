// Reproduced from ForgeADE Vault: /Users/hy4-mac-002/.forge-ade/studio/artifacts/art_motion-futuristic-brutalist-minimalist-k/current/index.html
// Zero WebKit / 100% Native Three.js r188 + Apple Metal (JSC)
(function() {



    // -------------------------------------------------------------------------
    // 1. Capture Mode & Stage Scaling (1920x1080 fixed composition)
    // -------------------------------------------------------------------------
    const params = new URLSearchParams(window.location.search);
    if (params.get('capture') === '1') {
      document.body.classList.add('is-capture');
    }

    const rootEl = document.getElementById('root');
    const STAGE_W = 1920;
    const STAGE_H = 1080;
    const DURATION = 16;

    function fitStageToViewport() {
      const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
      rootEl.style.transform = `scale(${scale})`;
    }
    fitStageToViewport();

    // -------------------------------------------------------------------------
    // 2. Renderer, Scene, Environment & Technical Light Backdrop
    // -------------------------------------------------------------------------
    const canvas = document.getElementById('webgl-stage');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(STAGE_W, STAGE_H, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const BACKDROP_HEX = 0xF4F4F0;
    scene.background = new THREE.Color(BACKDROP_HEX);
    scene.fog = new THREE.Fog(BACKDROP_HEX, 18, 36);

    // Studio softbox environment for crisp titanium reflections and glass refraction
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new THREE.RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // -------------------------------------------------------------------------
    // 3. Camera & Damped OrbitControls + Preset Switcher
    // -------------------------------------------------------------------------
    const camera = new THREE.PerspectiveCamera(34, STAGE_W / STAGE_H, 0.1, 60);

    const CAMERA_PRESETS = {
      front: {
        pos: new THREE.Vector3(0, 0.35, 8.8),
        target: new THREE.Vector3(0, 0.1, 0),
      },
      isometric: {
        pos: new THREE.Vector3(6.2, 4.1, 6.2),
        target: new THREE.Vector3(0, 0.05, 0),
      },
      top: {
        pos: new THREE.Vector3(0, 9.2, 0.01),
        target: new THREE.Vector3(0, 0, 0),
      },
    };

    camera.position.copy(CAMERA_PRESETS.isometric.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(CAMERA_PRESETS.isometric.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 14.0;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Smooth camera preset transition state
    let transitionActive = false;
    const transitionPos = new THREE.Vector3();
    const transitionTarget = new THREE.Vector3();

    const presetButtons = Array.from(document.querySelectorAll('.cam-btn'));
    const telemetryEl = document.getElementById('telemetry-readout');

    function setCameraPreset(presetKey) {
      const preset = CAMERA_PRESETS[presetKey];
      if (!preset) return;
      transitionPos.copy(preset.pos);
      transitionTarget.copy(preset.target);
      transitionActive = true;

      presetButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.preset === presetKey);
      });
    }

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setCameraPreset(btn.dataset.preset);
      });
    });

    // Yield preset transition immediately if user manually orbits
    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    // -------------------------------------------------------------------------
    // 4. Studio Lighting & Crisp Contact Shadow Floor
    // -------------------------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight(0xFFFFFF, 0xD8D6CE, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xFFFDF8, 2.35);
    keyLight.position.set(5.5, 9.5, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2.0;
    keyLight.shadow.camera.far = 22.0;
    const d = 4.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.00025;
    keyLight.shadow.normalBias = 0.018;
    keyLight.shadow.radius = 1.6;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xDCE6F2, 0.85);
    rimLight.position.set(-6.0, 3.5, -5.0);
    scene.add(rimLight);

    // Shadow-catching studio floor
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.ShadowMaterial({
      color: 0x0E0F12,
      opacity: 0.16,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.35;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Subtle architectural hairline plinth ring on the floor
    const plinthRingGeo = new THREE.RingGeometry(2.38, 2.40, 128);
    const plinthRingMat = new THREE.MeshBasicMaterial({
      color: 0xD2D4DA,
      side: THREE.DoubleSide,
    });
    const plinthRing = new THREE.Mesh(plinthRingGeo, plinthRingMat);
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = -2.348;
    scene.add(plinthRing);

    // -------------------------------------------------------------------------
    // 5. Procedural Textures (Matte Stone Grain & Brushed Titanium)
    // -------------------------------------------------------------------------
    const disposableTextures = [];

    function createStoneBumpTexture() {
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const imgData = ctx.createImageData(size, size);
      const data = imgData.data;

      // Deterministic pseudo-random stone aggregate grain
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < data.length; i += 4) {
        const v = Math.floor(115 + rand() * 35);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      disposableTextures.push(tex);
      return tex;
    }

    function createBrushedMetalTexture() {
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, size, size);

      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let y = 0; y < size; y++) {
        const shade = Math.floor(110 + rand() * 44);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, size, 1);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 6);
      disposableTextures.push(tex);
      return tex;
    }

    const stoneBump = createStoneBumpTexture();
    const brushedTex = createBrushedMetalTexture();

    // -------------------------------------------------------------------------
    // 6. Physically Based Materials (Stone, Titanium, Refractive Glass)
    // -------------------------------------------------------------------------
    const matLimestone = new THREE.MeshStandardMaterial({
      color: 0xD2CFC7,
      roughness: 0.88,
      metalness: 0.03,
      bumpMap: stoneBump,
      bumpScale: 0.012,
    });

    const matBasalt = new THREE.MeshStandardMaterial({
      color: 0x2B2D32,
      roughness: 0.84,
      metalness: 0.06,
      bumpMap: stoneBump,
      bumpScale: 0.015,
    });

    const matTitanium = new THREE.MeshStandardMaterial({
      color: 0xC6CBD2,
      roughness: 0.24,
      metalness: 0.88,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: 0.004,
      envMapIntensity: 1.25,
    });

    const matGlassFin = new THREE.MeshPhysicalMaterial({
      color: 0xFFFFFF,
      transmission: 0.92,
      opacity: 1,
      transparent: true,
      roughness: 0.05,
      metalness: 0.0,
      ior: 1.52,
      thickness: 0.65,
      attenuationColor: new THREE.Color(0xE4ECEF),
      attenuationDistance: 3.5,
      envMapIntensity: 1.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    // -------------------------------------------------------------------------
    // 7. Kinetic Brutalist Monument Geometry Assembly
    // -------------------------------------------------------------------------
    function createChamferedSlabGeometry(w, h, d, bevel = 0.035) {
      const shape = new THREE.Shape();
      const hw = w / 2 - bevel;
      const hh = h / 2 - bevel;
      shape.moveTo(-hw, -hh);
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh);
      shape.lineTo(-hw, hh);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.center();
      return geo;
    }

    function createMachinedRingGeometry(innerR, outerR, height) {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
      shape.holes.push(hole);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.015,
        bevelThickness: 0.015,
        curveSegments: 96,
      });
      geo.center();
      return geo;
    }

    const monumentRoot = new THREE.Group();
    monumentRoot.position.y = 0.1;
    scene.add(monumentRoot);

    // A. Interlocking Matte Stone Slabs (Core + 4 Cantilevered Monoliths)
    const coreGroup = new THREE.Group();
    monumentRoot.add(coreGroup);

    const centralPylonGeo = createChamferedSlabGeometry(0.68, 2.75, 0.68, 0.03);
    const centralPylon = new THREE.Mesh(centralPylonGeo, matBasalt);
    centralPylon.castShadow = true;
    centralPylon.receiveShadow = true;
    coreGroup.add(centralPylon);

    const slabGeoA = createChamferedSlabGeometry(1.75, 0.42, 0.92, 0.028);
    const slabGeoB = createChamferedSlabGeometry(0.92, 0.42, 1.75, 0.028);

    const slabUpperA = new THREE.Mesh(slabGeoA, matLimestone);
    slabUpperA.position.set(0.32, 0.72, 0);
    slabUpperA.castShadow = true;
    slabUpperA.receiveShadow = true;

    const slabLowerA = new THREE.Mesh(slabGeoA, matLimestone);
    slabLowerA.position.set(-0.32, -0.72, 0);
    slabLowerA.castShadow = true;
    slabLowerA.receiveShadow = true;

    const slabUpperB = new THREE.Mesh(slabGeoB, matLimestone);
    slabUpperB.position.set(0, 0.24, 0.28);
    slabUpperB.castShadow = true;
    slabUpperB.receiveShadow = true;

    const slabLowerB = new THREE.Mesh(slabGeoB, matLimestone);
    slabLowerB.position.set(0, -0.24, -0.28);
    slabLowerB.castShadow = true;
    slabLowerB.receiveShadow = true;

    coreGroup.add(slabUpperA, slabLowerA, slabUpperB, slabLowerB);

    // B. Brushed Titanium Gimbal Rings (3 Concentric Orthogonal Axes)
    const ringOuterGroup = new THREE.Group();
    const ringMidGroup = new THREE.Group();
    const ringInnerGroup = new THREE.Group();
    monumentRoot.add(ringOuterGroup, ringMidGroup, ringInnerGroup);

    const outerRingGeo = createMachinedRingGeometry(1.98, 2.12, 0.14);
    const outerRingMesh = new THREE.Mesh(outerRingGeo, matTitanium);
    outerRingMesh.castShadow = true;
    outerRingMesh.receiveShadow = true;
    ringOuterGroup.add(outerRingMesh);

    const midRingGeo = createMachinedRingGeometry(1.58, 1.70, 0.12);
    const midRingMesh = new THREE.Mesh(midRingGeo, matTitanium);
    midRingMesh.rotation.x = Math.PI / 2;
    midRingMesh.castShadow = true;
    midRingMesh.receiveShadow = true;
    ringMidGroup.add(midRingMesh);

    const innerRingGeo = createMachinedRingGeometry(1.22, 1.31, 0.09);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, matTitanium);
    innerRingMesh.rotation.y = Math.PI / 2;
    innerRingMesh.castShadow = true;
    innerRingMesh.receiveShadow = true;
    ringInnerGroup.add(innerRingMesh);

    // Precision titanium collar pins on outer ring
    const pinGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.24, 24);
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const pin = new THREE.Mesh(pinGeo, matTitanium);
      pin.position.set(Math.cos(angle) * 2.05, Math.sin(angle) * 2.05, 0);
      pin.rotation.z = angle + Math.PI / 2;
      pin.castShadow = true;
      ringOuterGroup.add(pin);
    }

    // C. Refractive Glass Fins (12 Radial Architectural Blades)
    const glassFinGroup = new THREE.Group();
    monumentRoot.add(glassFinGroup);

    const finGeo = createChamferedSlabGeometry(0.055, 2.15, 0.52, 0.008);
    const finMeshes = [];
    const FIN_COUNT = 12;

    for (let i = 0; i < FIN_COUNT; i++) {
      const pivot = new THREE.Group();
      const theta = (i / FIN_COUNT) * Math.PI * 2;
      pivot.rotation.y = theta;

      const fin = new THREE.Mesh(finGeo, matGlassFin);
      fin.position.set(0, 0, 1.44);
      fin.castShadow = true;
      pivot.add(fin);

      glassFinGroup.add(pivot);
      finMeshes.push({ pivot, fin, index: i });
    }

    // -------------------------------------------------------------------------
    // 8. Deterministic GSAP Master Timeline (window.__timelines.main)
    // -------------------------------------------------------------------------
    const state = { p: 0 };

    function applyMonumentPose(progress) {
      const tau = Math.PI * 2;
      const angle = progress * tau;

      // Seamless integer-harmonic rotations for exact 16s loop
      coreGroup.rotation.y = angle;
      coreGroup.position.y = Math.sin(angle * 2) * 0.06;

      // Interlocking slab counter-breathing
      const slide = Math.sin(angle) * 0.14;
      slabUpperA.position.x = 0.32 + slide;
      slabLowerA.position.x = -0.32 - slide;
      slabUpperB.position.z = 0.28 - slide;
      slabLowerB.position.z = -0.28 + slide;

      // Brushed titanium gimbal rings (harmonic 1x, 2x, 1x multi-axis)
      ringOuterGroup.rotation.y = -angle;
      ringOuterGroup.rotation.z = Math.sin(angle) * 0.24;

      ringMidGroup.rotation.x = angle;
      ringMidGroup.rotation.z = Math.cos(angle) * 0.35;

      ringInnerGroup.rotation.y = angle * 2;
      ringInnerGroup.rotation.x = Math.sin(angle * 2) * 0.28;

      // Refractive glass fins: slow counter-orbit + subtle helical wave pitch
      glassFinGroup.rotation.y = -angle;
      for (let i = 0; i < finMeshes.length; i++) {
        const item = finMeshes[i];
        const phase = (i / FIN_COUNT) * tau;
        item.fin.rotation.x = Math.sin(angle + phase) * 0.16;
      }
    }

    const tl = gsap.timeline({
      paused: false,
      repeat: -1,
    });

    tl.to(state, {
      p: 1,
      duration: DURATION,
      ease: 'none',
      onUpdate: () => {
        applyMonumentPose(state.p);
      },
    });

    // Expose deterministic timeline for OpenDesign / headless capture
    window.__timelines = window.__timelines || {};
    window.__timelines.main = tl;

    // -------------------------------------------------------------------------
    // 9. Timeline HUD Controls (Play/Pause, Scrub, Timecode)
    // -------------------------------------------------------------------------
    const playBtn = document.getElementById('hud-play-btn');
    const scrubInput = document.getElementById('hud-scrub');
    const timecodeEl = document.getElementById('hud-timecode');
    let isScrubbing = false;

    function formatTimecode(sec) {
      const clamped = Math.max(0, Math.min(DURATION, sec));
      const mins = Math.floor(clamped / 60);
      const secs = Math.floor(clamped % 60);
      const hundredths = Math.floor((clamped % 1) * 100);
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
    }

    function syncHud() {
      const t = tl.time() % DURATION;
      if (!isScrubbing) {
        scrubInput.value = t.toFixed(3);
      }
      timecodeEl.textContent = `${formatTimecode(t)} / 00:16.00`;
      playBtn.textContent = tl.paused() ? 'PLAY' : 'PAUSE';
    }

    playBtn.addEventListener('click', () => {
      if (tl.paused()) {
        tl.play();
      } else {
        tl.pause();
      }
      syncHud();
    });

    scrubInput.addEventListener('input', () => {
      isScrubbing = true;
      tl.pause();
      tl.time(parseFloat(scrubInput.value));
      applyMonumentPose(tl.progress());
      syncHud();
    });

    scrubInput.addEventListener('change', () => {
      isScrubbing = false;
    });

    // -------------------------------------------------------------------------
    // 10. Deterministic Delta-Clamped Render Loop & Telemetry
    // -------------------------------------------------------------------------
    const clock = new THREE.Clock();
    const spherical = new THREE.Spherical();
    const offsetVec = new THREE.Vector3();
    let rafId = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);

      // Clamp delta to prevent motion jumps after tab switching
      const dt = Math.min(clock.getDelta(), 0.05);

      if (transitionActive) {
        const lerpAlpha = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(transitionPos, lerpAlpha);
        controls.target.lerp(transitionTarget, lerpAlpha);
        if (
          camera.position.distanceToSquared(transitionPos) < 0.0002 &&
          controls.target.distanceToSquared(transitionTarget) < 0.0002
        ) {
          camera.position.copy(transitionPos);
          controls.target.copy(transitionTarget);
          transitionActive = false;
        }
      }

      controls.update();

      // Ensure pose reflects timeline even if externally scrubbed via window.__timelines.main.time(t)
      applyMonumentPose(tl.progress());
      syncHud();

      // Update Swiss telemetry readout
      offsetVec.copy(camera.position).sub(controls.target);
      spherical.setFromVector3(offsetVec);
      const azDeg = (((spherical.theta * 180) / Math.PI) + 360) % 360;
      const elDeg = 90 - (spherical.phi * 180) / Math.PI;
      telemetryEl.textContent = `AZ ${azDeg.toFixed(1).padStart(5, '0')}° · EL ${elDeg.toFixed(1).padStart(5, '0')}° · 60 FPS`;

      renderer.render(scene, camera);
    }

    // Initial pose & start loop
    applyMonumentPose(0);
    animate();

    // -------------------------------------------------------------------------
    // 11. Resize & Clean Disposal Contract
    // -------------------------------------------------------------------------
    function onWindowResize() {
      fitStageToViewport();
      camera.aspect = STAGE_W / STAGE_H;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(STAGE_W, STAGE_H, false);
    }
    window.addEventListener('resize', onWindowResize);

    window.__disposeScene = function disposeScene() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onWindowResize);
      tl.kill();
      controls.dispose();

      scene.traverse((obj) => {
        if (obj.geometry) {
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            if (m.roughnessMap) m.roughnessMap.dispose();
            m.dispose();
          });
        }
      });

      disposableTextures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  
})();
