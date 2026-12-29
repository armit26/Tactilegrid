# TactileGrid — Team Santa Claude

> **Any flat 2D floorplan → Interactive 3D navigator, high-contrast touch-and-voice map, and raised-line Braille SVG.**

TactileGrid turns any 2D building floorplan (uploaded PNG/JPG/WEBP image or one of three fictional sample blueprints) into two synchronized live renderers powered by one shared JSON blueprint contract.

---

## Features

- **Interactive 3D Explorer (`src/components/Floorplan3D.jsx`)**: Built with **plain `three`** (no `react-three-fiber`) featuring extruded translucent architectural walls, `EdgesGeometry` outlines, type-coded floor pads, floating high-DPI `THREE.Sprite` room labels, glowing elevated `TubeGeometry` + `CatmullRomCurve3` routes with an animated beacon, smooth `OrbitControls` (desktop + mobile touch pinch/orbit), drag-safe raycasting, camera presets (`Isometric`, `Top-Down`, `Reset View`), and `ResizeObserver` + full disposal.
- **Tactile & Voice Mode (`src/components/TactileVoiceCanvas.jsx`)**: WCAG AAA high-contrast obsidian (`#070B14`) HTML5 Canvas where dragging triggers low-frequency Web Audio wall thuds + `navigator.vibrate(25)` haptics, Web Audio room chimes, debounced Web Speech API room/exit announcements, harmonic on-route cues, and full spoken landmark directions.
- **Raised-Line Braille SVG Export (`src/utils/brailleSvgExport.js`)**: 1-click downloadable embossable SVG with thick high-contrast wall lines, tactile zone `<pattern>` textures (cross-hatch exits, dotted stairs/elevators, ribbed restrooms), dashed route line, and **Grade-1 Braille 6-dot cells**.
- **Vision Parser (`src/utils/visionParser.js`)**: Drag-and-drop or file-picker upload for PNG/JPG/WEBP floorplans. Uses the Gemini Vision REST API when `VITE_GEMINI_API_KEY` is configured and gracefully falls back to a deterministic local contrast analyzer when no key is set.
- **3 Fictional Sample Blueprints (`src/data/sampleFloorplans.js`)**: `Campus Block`, `Metro Station`, and `Hospital Wing` (zero real personal data, IDs, or phone numbers) plus a shortest-path Dijkstra/corridor router generating plain-language landmark instructions.

---

## Shared JSON Contract (0..1000 Normalized)

Both `Floorplan3D` and `TactileVoiceCanvas` (plus the Braille SVG exporter) consume the exact same JSON structure:

```json
{
  "id": "campus-block-fictional",
  "name": "Innovation Block — Level 3 (Sample)",
  "subtitle": "Academic Building · 10 Zones",
  "gridWidth": 1000,
  "gridHeight": 1000,
  "rooms": [
    {
      "id": "cb-exit-main",
      "name": "Main Entrance",
      "type": "exit",
      "x": 390,
      "y": 820,
      "width": 220,
      "height": 140
    }
  ]
}
```

Valid `type` values: `"room" | "corridor" | "exit" | "stairs" | "restroom" | "elevator"`.

Component signature preserved strictly:

```jsx
export default function Floorplan3D({ floorplan, startRoomId, endRoomId, activeRoute = [], onSelectRoom })
```

---

## 10 Micro-Interactions (`src/components/interactions/`)

1. **`ToggleSquash.jsx`** — Physical squash-and-stretch switch for `3D Explorer` ↔ `Tactile & Voice` mode and audio/voice toggles.
2. **`HoldToDelete.jsx`** — 1.2s press-and-hold radial SVG ring with micro-shake for clearing routes, pins, or deleting uploaded maps (with Undo toast).
3. **`GlidingTab.jsx`** — Framer Motion `layoutId` sliding pill for the blueprint switcher and inspector panel tabs (`Explore` | `Route` | `Directions`).
4. **`MenuFromButton.jsx`** — Floating `+ Quick Actions` FAB expanding physically from its origin (closes on `Escape` or outside click).
5. **`SkeletonHandoff.jsx`** — Shimmer skeleton crossfade during map switching, Vision parsing, and pull-to-refresh.
6. **`ButtonToProgress.jsx`** — Morphing progress bar + checkmark confirmation for `Export Braille SVG` and `Upload 2D Map`.
7. **`SearchUnroll.jsx`** — Compact header icon that unrolls into a live case-insensitive zone search pill.
8. **`DragTilt.jsx`** — Pointer-driven 3D perspective & drag-tilt spotlight cards for sample blueprint previews.
9. **`ElasticPull.jsx`** — Damped rubber-band overscroll pull-to-refresh wrapper on the zones list.
10. **`LiquidHeart.jsx`** — Liquid SVG clip-path wave fill + burst dot bookmark button persisted in `localStorage`.

---

## Local Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

### Optional: Live Gemini Vision Parsing

Copy `.env.example` to `.env` and add your Gemini API key:

```env
VITE_GEMINI_API_KEY=your_api_key_here
```

Without a key, TactileGrid runs in transparent **Demo Vision mode** using a deterministic client-side contrast parser. Never commit `.env` (already excluded in `.gitignore`).

---

## AI Tools Disclosure

This project was designed and built with assistance from **Google Antigravity** and **Gemini** (for architecture scaffolding, Three.js rendering, accessibility logic, and Vision API integration). All sample floorplans use strictly fictional data. No API keys are hardcoded or committed to source control.