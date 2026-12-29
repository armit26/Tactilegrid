<div align="center">

<img src="./docs/architecture.svg" alt="TactileGrid — 2D Floorplan to 3D Explorer, Tactile & Voice Map, and Braille SVG" width="100%" />

# TactileGrid

### Any flat 2D floorplan → Interactive 3D navigator, spatial tactile-and-voice map, and embossable Grade-1 Braille SVG.

**Built by Team Santa Claude** for **Build with AI: ABC Hackathon** (ISE Department, DSATM Bengaluru)

<p>
  <a href="https://github.com/armit26/Tactilegrid/releases">
    <img src="https://img.shields.io/github/v/tag/armit26/Tactilegrid?label=release&color=E5F34A&labelColor=141B2D&style=flat-square" alt="Latest Release Tag" />
  </a>
  <a href="https://github.com/armit26/Tactilegrid/commits/main">
    <img src="https://img.shields.io/github/last-commit/armit26/Tactilegrid?color=38BDF8&labelColor=141B2D&style=flat-square" alt="Last Commit" />
  </a>
  <a href="https://github.com/armit26/Tactilegrid/stargazers">
    <img src="https://img.shields.io/github/stars/armit26/Tactilegrid?color=FACC15&labelColor=141B2D&style=flat-square" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/armit26/Tactilegrid/network/members">
    <img src="https://img.shields.io/github/forks/armit26/Tactilegrid?color=10B981&labelColor=141B2D&style=flat-square" alt="GitHub Forks" />
  </a>
  <a href="https://github.com/armit26/Tactilegrid/issues">
    <img src="https://img.shields.io/github/issues/armit26/Tactilegrid?color=F97316&labelColor=141B2D&style=flat-square" alt="Open Issues" />
  </a>
  <img src="https://img.shields.io/badge/React-19.3-2563EB?labelColor=141B2D&style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js-0.188-0891B2?labelColor=141B2D&style=flat-square" alt="Three.js" />
  <img src="https://img.shields.io/badge/Vite-8.4-646CFF?labelColor=141B2D&style=flat-square" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-38BDF8?labelColor=141B2D&style=flat-square" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Gemini_Vision-Serverless-10B981?labelColor=141B2D&style=flat-square" alt="Gemini Vision" />
</p>

<p>
  <a href="#-live-preview--screenshots"><strong>Screenshots</strong></a> ·
  <a href="#-features"><strong>Features</strong></a> ·
  <a href="#-architecture"><strong>Architecture</strong></a> ·
  <a href="#-controls--accessibility"><strong>Controls</strong></a> ·
  <a href="#-local-setup"><strong>Local Setup</strong></a> ·
  <a href="#-contributors"><strong>Team</strong></a>
</p>

</div>

---

## 🎯 Problem Statement

Static 2D floorplans and wall-mounted campus maps are difficult for newcomers to orient quickly—and completely unusable for blind and low-vision visitors. **TactileGrid** bridges that gap from a single floorplan image, producing three synchronized outputs at once:

1. **Interactive 3D Explorer** — rotatable, walkable architectural maquette with an articulated 3D avatar.
2. **Spatial Tactile & Voice Map** — stereo-panning audio, wall vibration haptics, keyboard navigation, and spoken landmark guidance (in 2D Flat or 2.5D Relief).
3. **Embossable Grade-1 Braille SVG** — ready for tactile printers, swell paper, or 3D-printed relief plates.

---

## 📸 Live Preview & Screenshots

### 01 · Scroll-Driven 3D Architectural Landing Flythrough
<p align="center">
  <img src="./docs/screenshots/landing-flythrough.png" alt="TactileGrid scroll-driven 3D architectural landing flythrough with glowing wayfinding portal rings" width="100%" />
</p>

> Scroll through blueprint-edged towers and glowing wayfinding portal rings, past floating embossed Braille dot plaques and a 3D miniature floorplate, or press **`auto-fly`** for a hands-free cinematic intro straight into `#studio`.

### 02 · Interactive Studio Highlights

| Mode | What You Experience |
| :--- | :--- |
| **3D Explorer** | Furnished architectural rooms with mullioned glass walls, terrazzo tiles, `EXIT` canopies, stepped stairs with handrails, illuminated elevator cabs, tactile corridor strips, **Solid / Low / X-Ray** wall toggle, **Fullscreen**, and an articulated 3D person walking Start → Dest with **3rd-Person chase cam**. |
| **Tactile & Voice (2D / 2.5D)** | Drag, tap, or navigate with **Arrow keys** across Paper or AAA High-Contrast obsidian modes. Triggers stereo-panned Web Audio (`StereoPannerNode`), wall-boundary buzz (`navigator.vibrate`), visual ripples, spoken landmark readouts, and an interactive **2.5D Relief** CSS tilt toggle. |
| **Braille SVG Export** | One-click downloadable raised-line SVG with **Grade-1 6-dot Braille cells**, hatched exits, dotted stairs/elevators, ribbed restrooms, North compass arrow, and legend. |

*(Drop `studio-3d.png`, `tactile-2d.png`, and `braille-svg.png` into `docs/screenshots/` to display additional live captures right here.)*

---

## ✨ Features

- **Gemini Vision Floorplan Parsing (`api/parse-floorplan.js`)**
  - Drag-and-drop or click to upload any flat 2D floorplan / wall-map photo (**PNG, JPG, WEBP**).
  - Serverless Vercel endpoint extracts spaces into a normalized `0..1000` grid with automatic bounding-box fit normalization and **multi-model fallback** (`gemini-2.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.5-flash-lite` → `gemini-3.5-flash` → `gemini-flash-latest` → `gemini-3-flash-preview` → `gemini-2.5-flash`).
  - `GEMINI_API_KEY` stays strictly server-side—never bundled into client JavaScript.

- **Scroll-Driven 3D Landing Flythrough (`src/components/LandingFlythrough.jsx`)**
  - Full-bleed sticky Three.js canyon flythrough with clickable chapter scrubber (`01 Skyline` → `02 Blueprint Scan` → `03 TactileGrid` → `04 Live Studio`), `auto-fly` / `pause`, pointer parallax, `Skip to App`, `prefers-reduced-motion` support, and `IntersectionObserver` pause when off-screen to free GPU for the studio.

- **3D Architectural Explorer (`src/components/Floorplan3D.jsx`)**
  - Built with **plain `three` (v0.188)**—no `react-three-fiber` overhead or peer conflicts.
  - Modularized with `floorplan3dActors.js`, `floorplan3dTextures.js`, and `floorplan3dHelpers.js`.
  - Procedural `CanvasTexture` terrazzo floors, mullioned curtain walls, raised yellow tactile corridor guide strips, furnished room tables/chairs/monitors, glowing `EXIT` canopies, stairs with twin handrails, glass elevator shafts, restroom partitions, outer landscape trees, and corner bollards.
  - **Articulated 3D walking avatar** (head + visor, jacket, hi-vis lime backpack, swinging arms, striding legs, step bob, forward feet chevron) + **3rd-Person chase camera**.
  - **Solid / Low / X-Ray** wall toggle, hover wireframe outline, click-to-focus camera fly-to, smart screen-space label anti-overlap, `2048×2048` soft shadows, and **Fullscreen** toggle.

- **Tactile & Voice Mode (`src/components/InteractiveMap2D.jsx` + `src/components/TactileCanvas.jsx`)**
  - Drag, tap, or explore with keyboard **Arrow keys** (`Space` announces position, `Enter` selects room).
  - Real-time stereo panning (`StereoPannerNode`), wall-boundary buzz/haptics, animated ripple rings, **Paper / High-Contrast** studio theming, **Fullscreen**, and **2D Flat / 2.5D Relief** perspective tilt wrapper.

- **Grade-1 Braille SVG Export (`src/utils/brailleSvg.js`)**
  - One-click printable SVG with 6-dot Grade-1 Braille Unicode dot matrices, distinct tactile hatch patterns for exits/stairs/elevators/restrooms, dashed route path, North arrow, and legend.

- **Shortest-Path Routing & Accessibility Audit (`src/utils/routing.js`)**
  - Corridor-aware shortest-path engine with spoken step-by-step landmark directions, distance estimate, and real-time readiness score checking exits, step-free vertical access, corridors, and restrooms.

- **3 Strictly Fictional Sample Blueprints (`src/data/sampleFloorplans.js`)**
  - `Innovation Block — Level 3` (Campus)
  - `Indiranagar Metro Concourse` (Transit)
  - `City General — Outpatient Wing B` (Healthcare)

---

## 🏗 Architecture

```mermaid
flowchart LR
    A["2D Floorplan Image<br/>or 3 Sample Maps"] --> B["POST /api/parse-floorplan<br/>(Gemini Vision Serverless)"]
    B --> C["Normalized JSON<br/>0..1000 Grid Contract"]
    C --> D["src/utils/routing.js<br/>Shortest Path + Audit"]
    C --> E["Floorplan3D.jsx<br/>Three.js Maquette + Avatar"]
    C --> F["InteractiveMap2D.jsx<br/>TactileCanvas + Stereo Audio"]
    C --> G["brailleSvg.js<br/>Grade-1 Braille SVG Export"]
    D --> E
    D --> F
    D --> G
```

<details>
<summary><strong>📄 View Shared <code>0..1000</code> JSON Blueprint Contract</strong></summary>

```json
{
  "id": "campus-block-3",
  "name": "Innovation Block — Level 3",
  "category": "Campus (Sample)",
  "gridWidth": 1000,
  "gridHeight": 1000,
  "rooms": [
    {
      "id": "c1",
      "name": "Central Spine Corridor",
      "type": "corridor",
      "x": 80,
      "y": 420,
      "width": 840,
      "height": 150
    }
  ]
}
```

Valid `type` values: `"room"` · `"corridor"` · `"exit"` · `"stairs"` · `"elevator"` · `"restroom"`

`Floorplan3D` component signature:
```jsx
export default function Floorplan3D({ floorplan, startRoomId, endRoomId, activeRoute = [], onSelectRoom })
```

</details>

<details>
<summary><strong>🗂 View Project Structure</strong></summary>

```text
Tactilegrid/
├── api/
│   └── parse-floorplan.js            # Serverless Gemini Vision parser + bbox normalizer
├── docs/
│   ├── architecture.svg              # Dynamic SVG pipeline diagram
│   └── screenshots/
│       └── landing-flythrough.png    # Captured WebGL landing flythrough preview
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── components/
│   │   ├── Floorplan3D.jsx           # Plain Three.js 3D viewer + Blender nav + Fullscreen
│   │   ├── floorplan3dActors.js      # Articulated walking avatar + furnished room interiors
│   │   ├── floorplan3dHelpers.js     # Scales, styles, label sprites, camera presets
│   │   ├── floorplan3dTextures.js    # Procedural CanvasTextures (tiles, windows, tactile strip)
│   │   ├── InteractiveMap2D.jsx      # 2D Flat / 2.5D Relief CSS tilt wrapper
│   │   ├── LandingFlythrough.jsx     # Scroll-driven 3D canyon landing intro
│   │   └── TactileCanvas.jsx         # Stereo audio, speech, haptics & keyboard canvas
│   ├── data/
│   │   └── sampleFloorplans.js       # 3 strictly fictional sample layouts
│   ├── utils/
│   │   ├── brailleSvg.js             # Grade-1 Braille 6-dot embossable SVG exporter
│   │   └── routing.js                # Shortest-path router + accessibility readiness audit
│   ├── App.jsx                       # Studio shell, drag-drop upload, room finder, theming
│   ├── index.css                     # Drafting Paper & High-Contrast design tokens
│   └── main.jsx
├── .env.example                      # Blank server-side GEMINI_API_KEY template
├── .github/CODEOWNERS                # Review routing (@armit26)
├── .oxlintrc.json                    # Fast oxlint ruleset
├── index.html
├── package.json
└── vite.config.js
```

</details>

---

## 🎮 Controls & Accessibility

| Mode | Input | Action |
| :--- | :--- | :--- |
| **3D Explorer** | Left / Middle Drag | Orbit camera (Blender-style) |
| **3D Explorer** | Right Drag | Pan viewport |
| **3D Explorer** | Scroll / Pinch | Zoom in & out |
| **3D Explorer** | `W` `A` `S` `D` / Arrows / `Q` `E` | Free-fly camera (`Shift` to sprint) |
| **3D Explorer** | `1` / `3` / `7` / `0` (`R`) | Front / Side / Top-Down / Isometric Reset |
| **3D Explorer** | `Space` | Walk / Pause articulated 3D avatar |
| **3D Explorer** | Click Room | Smooth camera fly-to + select endpoint |
| **Tactile & Voice** | Drag / Touch | Stereo audio cues, wall buzz & spoken rooms |
| **Tactile & Voice** | `Arrow Keys` | Step tactile cursor across floorplan |
| **Tactile & Voice** | `Space` / `Enter` | Speak current position / select room |

---

## 🚀 Local Setup

```bash
git clone https://github.com/armit26/Tactilegrid.git
cd Tactilegrid
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY=your_key to .env.local (never commit it)
npm run dev
```

### Scripts

```bash
npm run dev       # Start Vite dev server (http://localhost:5173)
npm run build     # Production bundle -> dist/
npm run preview   # Preview production build locally
npm run lint      # Run oxlint across the repository
```

> **Note:** For testing `/api/parse-floorplan` locally, run with Vercel CLI (`vercel dev`) so the serverless function reads `GEMINI_API_KEY` from `.env.local`.

---

## 🛡 Deployment & Security

- **Platform:** Deployed on **Vercel** with Vite static output (`dist/`) and serverless API routes under `api/`.
- **Secret Hygiene:** `GEMINI_API_KEY` is read strictly inside `api/parse-floorplan.js` and is never exposed in client bundles. `.env*` files are gitignored while `.env.example` stays blank.
- **Privacy:** All built-in sample blueprints use strictly fictional building layouts and room names.
- **AI Tools Disclosure:** Built with assistance from **Google Antigravity** and **Gemini** for vision parsing, architecture scaffolding, Three.js rendering polish, and documentation.

---

## 🤝 Contributing

1. Fork or clone the repository and branch from latest `main`:
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/your-feature-name
   ```
2. Keep changes focused and run verification before opening a PR:
   ```bash
   npm run build && npm run lint
   ```
3. Open a Pull Request against `main` (`.github/CODEOWNERS` automatically assigns review to **`@armit26`**).

---

## 👥 Contributors — Team Santa Claude

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/armit26">
        <img src="https://github.com/armit26.png?size=96" width="80" height="80" alt="Armit" style="border-radius:50%" /><br />
        <sub><b>Armit (@armit26)</b></sub>
      </a><br />
      <sub>Gemini Vision API · Tactile/Voice · Braille SVG · Routing &amp; Fullscreen</sub>
    </td>
    <td align="center">
      <a href="https://github.com/VoidxAyush">
        <img src="https://github.com/VoidxAyush.png?size=96" width="80" height="80" alt="Ayush Singh" style="border-radius:50%" /><br />
        <sub><b>Ayush Singh (@VoidxAyush)</b></sub>
      </a><br />
      <sub>3D Explorer · Landing Flythrough · Blender Nav · Walking Avatar · Studio UI</sub>
    </td>
    <td align="center">
      <a href="https://github.com/pathakayushi133">
        <img src="https://github.com/pathakayushi133.png?size=96" width="80" height="80" alt="Ayushi Pathak" style="border-radius:50%" /><br />
        <sub><b>Ayushi Pathak (@pathakayushi133)</b></sub>
      </a><br />
      <sub>Problem Statement · Product Narrative &amp; Pitch Docs</sub>
    </td>
    <td align="center">
      <a href="https://github.com/moulyasnayak">
        <img src="https://github.com/moulyasnayak.png?size=96" width="80" height="80" alt="Moulya S Nayak" style="border-radius:50%" /><br />
        <sub><b>Moulya S Nayak (@moulyasnayak)</b></sub>
      </a><br />
      <sub>Documentation · Feature Revision &amp; QA Review</sub>
    </td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/armit26/Tactilegrid/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=armit26/Tactilegrid" alt="TactileGrid Contributors" />
  </a>
</p>

---

<div align="center">
  <sub>Made with purpose by <strong>Team Santa Claude</strong> · Build with AI: ABC Hackathon · ISE Dept., DSATM Bengaluru</sub>
</div>