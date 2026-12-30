---
name: babylonjs-studio
description: Author full-feature Babylon.js WebGL2/WebGPU scenes for Arca Studio with PBRMaterial, NodeMaterial, GlowLayer, ParticleSystem, shadows, scene.pick AI annotation hooks, and clean dispose lifecycle.
---

# Babylon.js Authoring in Arca Studio

When creating or editing a Babylon.js `.html` scene for Arca Studio:

1. **Detection:** Include `BABYLON` (local `../vendor/babylon.js` or CDN fallback `https://cdn.babylonjs.com/babylon.js`) so Arca Studio automatically routes the file to the full Babylon.js host.
2. **Recommended features:** `BABYLON.PBRMaterial` (`clearCoat`, `subSurface`, `metallic`, `roughness`), `GlowLayer`, `ShadowGenerator`, `ParticleSystem`, `ArcRotateCamera`, and `NodeMaterial`.
3. **Always implement the Studio Contract & Cleanup:**
   ```js
   window.__arcaStudio = {
     engine: "babylonjs",
     setPlaying(v) { playing = !!v; },
     setTime(t) { simTime = Number(t) || 0; scene.render(); },
     setWireframe(v) { /* toggle material wireframe */ },
     setParticles(v) { v ? ps.start() : ps.stop(); },
     setLighting(idx) { /* 0/1/2 studio presets */ },
     setTool(tool) { currentTool = tool; }
   };
   window.arcaStudio = window.__arcaStudio;
   window.__arcaDispose = () => { scene.dispose(); engine.dispose(); };
   ```
4. **Raycast AI Annotations:** Give every meaningful mesh a clear name (`mesh.name = "Accent_Ring"`). In `scene.onPointerDown`, when `currentTool === "annotate"`, call `scene.pick(...)` and emit `window.arcaPost({ type: "annotate_pick", engine: "babylonjs", nx, ny, targetName, targetMeta, timeSec })`.
