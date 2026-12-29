# TactileGrid

> Any flat 2D floorplan → Interactive 3D navigator, spatial tactile-and-voice map, and embossable Grade-1 Braille SVG.

Built by **Team Santa Claude** for the Build with AI: ABC Hackathon (DSATM Bengaluru).

## Features

- **Gemini Vision Parsing (`/api/parse-floorplan`)**: Upload any 2D floorplan or campus map photo (PNG/JPG/WEBP). The serverless backend extracts spaces into a normalized `0..1000` grid with auto-fit scaling and multi-model fallback—API keys stay strictly server-side.
- **3D Explorer (`src/components/Floorplan3D.jsx`)**: Plain Three.js interactive viewer with extruded translucent walls, floating labels, camera presets (`Isometric`, `Top-Down`, `Reset View`), and animated route display.
- **Tactile & Voice Mode (`src/components/TactileCanvas.jsx`)**: Explore by dragging, tapping, or using **Arrow keys** (`Space` speaks position, `Enter` selects a room). Features **spatial stereo audio** (`StereoPannerNode`), wall-boundary buzz/haptics, ripple rings, and Paper/High-Contrast mode.
- **Grade-1 Braille SVG Export (`src/utils/brailleSvg.js`)**: One-click printable SVG with 6-dot Grade-1 Braille cells, tactile hatch patterns (exits, stairs/elevators, restrooms), North arrow, and legend.
- **Routing & Accessibility Audit (`src/utils/routing.js`)**: Computes shortest corridor/direct paths with spoken landmark directions and grades exits, step-free access, corridors, and restrooms.

## Local Setup

    npm install
    cp .env.example .env.local
    # Add GEMINI_API_KEY=your_key to .env.local (never commit it)
    npm run dev

## Build

    npm run build

## Responsible AI & Security

- `GEMINI_API_KEY` is used exclusively inside `api/parse-floorplan.js` and never bundled into client JavaScript.
- Built-in sample layouts use strictly fictional data.
