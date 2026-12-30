---
name: threejs-studio
description: Author full-feature Three.js r188 WebGL2/WebGPU scenes for Arca Studio with PBR, custom GLSL ShaderMaterial, shadows, OrbitControls, raycast AI annotation hooks, and low-RAM dispose lifecycle.
---

# Three.js Authoring in Arca Studio

When creating or editing a Three.js `.html` scene for Arca Studio:

1. **Full feature support:** The Studio runs Three.js scenes inside an isolated, drop-per-file `WKWebView` with DPR cap (default `1.0` Eco). You can use full `THREE.WebGLRenderer`, `MeshPhysicalMaterial` (`clearcoat`, `transmission`, `ior`), `PCFSoftShadowMap`, `ShaderMaterial`, `onBeforeCompile`, `Points`, `InstancedMesh`, `EffectComposer` post-processing, and `OrbitControls`.
2. **Always implement the Studio Contract:**
   ```js
   window.__arcaStudio = {
     engine: "threejs",
     setPlaying(v) { playing = !!v; },
     setTime(t) { simTime = Number(t) || 0; renderAt(simTime); },
     setWireframe(v) { /* toggle mesh wireframe */ },
     setParticles(v) { /* toggle particle visibility */ },
     setLighting(idx) { /* 0=Studio Dark, 1=Neutral Key, 2=Architectural Rim */ },
     setTool(tool) { currentTool = tool; } // "orbit" | "annotate"
   };
   window.arcaStudio = window.__arcaStudio;
   ```
3. **Always implement cleanup (`__arcaDispose`):** Dispose geometries, materials, textures, and call `renderer.dispose()` + `renderer.forceContextLoss()` so switching files releases GPU memory cleanly.
4. **Raycast AI Annotations:** Name hero meshes (`mesh.name = "Hero_Sign"`). When `currentTool === "annotate"`, raycast on `pointerdown` and call `window.arcaPost({ type: "annotate_pick", engine: "threejs", nx, ny, targetName, targetMeta, timeSec })`.
5. **Responding to annotations:** Read `targetName`, `targetMeta`, and `timeSec` from the prompt/MCP `studio_list_annotations`, edit the exact mesh/shader/material directly in the active file, and call `studio_resolve_annotation` when done.
