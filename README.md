# TactileGrid

> Any flat 2D floorplan -> Interactive 3D navigator, spatial tactile-and-voice map, and embossable Grade-1 Braille SVG.

Built by **Team Santa Claude** for the Build with AI: ABC Hackathon (ISE Department, DSATM Bengaluru).

## Problem Statement

Static 2D floorplans and campus maps are hard for blind and low-vision visitors—and newcomers—to translate into spatial routes, accessible exits, or physical tactile aids. TactileGrid turns flat floorplan images into an interactive 3D walkthrough, stereo-panning tactile-and-voice map, accessibility audit, and embossable Grade-1 Braille SVG.

## Features

- **Gemini Vision Parsing (`/api/parse-floorplan`)**: Upload any 2D floorplan or campus wall-map photo (PNG, JPG, WEBP). A Vercel serverless endpoint extracts spaces into a normalized `0..1000` grid with auto-fit scaling and multi-model fallback while keeping API keys server-side.
- **3D Explorer (`src/components/Floorplan3D.jsx` + `floorplan3dActors.js` / `floorplan3dTextures.js` / `floorplan3dHelpers.js`)**: Three.js architectural viewer with procedural floor/window textures, furnished rooms, stairs/elevators/exit canopies, Solid / Low / X-Ray wall modes, Blender-style navigation (`WASD`/`QE` fly, `1`/`3`/`7`/`0`/`R` views, `Space` walk), an articulated walking avatar with 3rd-person chase camera, and a viewport Fullscreen toggle.
- **Landing Flythrough (`src/components/LandingFlythrough.jsx`)**: Scroll-driven and `auto-fly` 3D intro with chapter scrubbing before entering `#studio`.
- **Tactile & Voice Mode (`src/components/InteractiveMap2D.jsx` + `src/components/TactileCanvas.jsx`)**: Drag, tap, or use Arrow keys (`Space` speaks position, `Enter` selects a room) with stereo panning (`StereoPannerNode`), wall-boundary buzz/haptics, ripple rings, Paper / High-Contrast themes, and a 2D Flat / 2.5D Relief switcher.
- **Grade-1 Braille SVG Export (`src/utils/brailleSvg.js`)**: One-click printable SVG with 6-dot Grade-1 Braille cells, tactile hatch patterns for exits, stairs, elevators, and restrooms, North arrow, and legend.
- **Routing & Accessibility Audit (`src/utils/routing.js`)**: Computes shortest corridor/direct paths with spoken landmark directions and checks exits, step-free access, corridors, and restrooms.

## Local Setup

    npm install
    cp .env.example .env.local
    # Add GEMINI_API_KEY=your_key to .env.local (never commit it)
    npm run dev

## Build

    npm run build

## Deployment & Security

- Deployed on Vercel with Vite (`dist/`) and serverless API routes under `api/`.
- `GEMINI_API_KEY` is read strictly inside `api/parse-floorplan.js` and is never bundled into client JavaScript.
- Built-in sample layouts use fictional data.
