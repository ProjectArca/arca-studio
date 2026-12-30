---
name: arcamotion-authoring
description: Author deterministic HTML/CSS3/SVG/Canvas/GSAP motion graphics compositions for ArcaMotion (0% WebKit native preview + 1080p60 MP4 export) with soundboard <audio src="sfx:..."> cues and AI annotation precision edits.
---

# ArcaMotion Authoring in Arca Studio

Motion (`*.html`) files are rendered natively by **ArcaMotion** (0% WebKit) — preview frames, filmstrip snippets, waveforms, and final MP4 export are pixel-for-pixel identical.

1. **Composition Contract:**
   - Set `<body data-width="1920" data-height="1080" data-fps="60" data-duration="12">`.
   - Prefer deterministic CSS `@keyframes`, inline SVG, Canvas 2D, and time-driven GSAP/JS seek (`window.__seek(t)` or `data-start` / `data-duration`).
   - Supported high-impact CSS: `filter: blur(R)`, `backdrop-filter: blur(R)`, `mix-blend-mode: screen`, `box-shadow`, linear/radial/conic gradients, SVG `<filter>` DAGs (glow, goo, RGB split).
2. **Soundboard Audio Cues (48 kHz Stereo):**
   Embed SFX or WAV tracks directly in HTML:
   ```html
   <audio src="sfx:whoosh" data-start="1.2" data-duration="0.8" data-volume="0.85" data-fx="reverb=0.35"></audio>
   ```
   Built-in presets: `whoosh`, `swoosh`, `pop`, `click`, `impact`, `subdrop`, `chime`, `riser`, `pad`, `shimmer`, `glitch`, `typewriter`.
3. **Annotation-Driven Edits:**
   - When an annotation has `target="#headline"` (e.g. *"di tulisan ini ganti style"*), update that exact CSS selector/element's typography, color, gradient, shadow, or filter.
   - When an annotation has a time range `t=2.4..3.8s` (e.g. *"di detik ini ganti effect"*), scope your animation/SVG-filter/effect change strictly to `[2.4, 3.8]` and optionally insert a matching `<audio src="sfx:...">` cue at `data-start="2.4"`.
   - Give important elements clear `id` attributes so filmstrip inspection and click-to-annotate produce clean selectors.
