import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { ArrowDown, Pause, Play, Sparkles, Compass } from 'lucide-react';

const CHAPTERS = [
  {
    id: 'skyline',
    label: 'Skyline',
    stop: 0.0,
    eyebrow: '01 / Flat Maps Fail Everyone',
    title: 'Walk through the maze.',
    body: 'Colleges, hospitals, and metro hubs pin flat 2D maps on walls. Scroll to fly between the buildings.',
  },
  {
    id: 'vision',
    label: 'Blueprint Scan',
    stop: 0.34,
    eyebrow: '02 / AI Vision Extrusion',
    title: 'Walls rise into depth.',
    body: 'One vision scan reads rooms, corridors, lifts, and exits into a single normalized 0..1000 blueprint.',
  },
  {
    id: 'reveal',
    label: 'TactileGrid',
    stop: 0.68,
    eyebrow: '03 / Two Modes · One Map',
    title: 'TactileGrid',
    body: 'Interactive 3D navigation for everyone. Touch, voice, vibration & raised-line Braille SVG for the visually impaired.',
  },
  {
    id: 'studio',
    label: 'Live Studio',
    stop: 0.94,
    eyebrow: '04 / Team Santa Claude',
    title: 'Step inside the studio.',
    body: 'Upload a 2D floorplan, walk a live 3D route, or drag in Tactile & Voice mode right below.',
  },
];

function createFacadeTexture(accentHex = '#38BDF8', seed = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep architectural concrete/glass base
  ctx.fillStyle = '#0B1221';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal floor slab lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Vertical mullion lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Deterministic illuminated architectural windows
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 7; col++) {
      const r = rand();
      if (r > 0.62) {
        const isWarm = r > 0.87;
        ctx.fillStyle = isWarm
          ? `rgba(250, 204, 21, ${(0.3 + rand() * 0.52).toFixed(2)})`
          : accentHex === '#38BDF8'
            ? `rgba(56, 189, 248, ${(0.18 + rand() * 0.36).toFixed(2)})`
            : `rgba(16, 185, 129, ${(0.18 + rand() * 0.36).toFixed(2)})`;
        ctx.fillRect(14 + col * 33, 18 + row * 32, 20, 12);
      } else if (r > 0.42) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(14 + col * 33, 18 + row * 32, 20, 12);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBraillePanelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090F1E';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(229, 243, 74, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Embossed Grade-1 Braille cells representing "TACTILE"
  const pattern = [
    [2, 3, 4, 5],
    [1],
    [1, 4],
    [2, 3, 4, 5],
    [2, 4],
    [1, 2, 3],
    [1, 5],
  ];
  const dotPos = {
    1: [0, 0],
    2: [0, 16],
    3: [0, 32],
    4: [14, 0],
    5: [14, 16],
    6: [14, 32],
  };

  pattern.forEach((cell, i) => {
    const ox = 28 + i * 30;
    const oy = 46;
    [1, 2, 3, 4, 5, 6].forEach((d) => {
      const [dx, dy] = dotPos[d];
      const active = cell.includes(d);
      ctx.beginPath();
      ctx.arc(ox + dx, oy + dy, active ? 5 : 2.2, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#E5F34A' : 'rgba(56, 189, 248, 0.2)';
      ctx.fill();
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getActiveChapterIndex(p) {
  if (p < 0.22) return 0;
  if (p < 0.52) return 1;
  if (p < 0.84) return 2;
  return 3;
}

export default function LandingFlythrough({ onEnterStudio }) {
  const trackRef = useRef(null);
  const canvasHostRef = useRef(null);
  const progressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const visibleRef = useRef(true);
  const autoFlyRef = useRef(false);

  const [progress, setProgress] = useState(0);
  const [autoFlying, setAutoFlying] = useState(false);

  const jumpToProgress = useCallback((stopRatio) => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = el.offsetTop + stopRatio * maxScroll;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleEnterStudio = useCallback(() => {
    autoFlyRef.current = false;
    setAutoFlying(false);
    if (typeof onEnterStudio === 'function') onEnterStudio();
  }, [onEnterStudio]);

  const toggleAutoFly = useCallback(() => {
    setAutoFlying((prev) => {
      const next = !prev;
      autoFlyRef.current = next;
      // If already near the end, restart gently from top
      if (next && progressRef.current > 0.92) {
        const el = trackRef.current;
        if (el) window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
      }
      return next;
    });
  }, []);

  // Track window scroll mapped to [0..1]
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / maxScroll));
      progressRef.current = raw;
      setProgress(raw);
    };

    const onWheel = () => {
      if (autoFlyRef.current) {
        autoFlyRef.current = false;
        setAutoFlying(false);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchmove', onWheel, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onWheel);
    };
  }, []);

  // Smooth Auto-Fly driver
  useEffect(() => {
    if (!autoFlying) return;
    let rafId = null;
    let last = performance.now();

    const step = (now) => {
      if (!autoFlyRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = trackRef.current;
      if (el) {
        const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
        const nextP = Math.min(1, progressRef.current + dt * 0.11);
        window.scrollTo({ top: el.offsetTop + nextP * maxScroll, behavior: 'instant' });
        if (nextP >= 1) {
          autoFlyRef.current = false;
          setAutoFlying(false);
          return;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [autoFlying]);

  // Procedural Three.js Architectural Canyon Fly-Through
  useEffect(() => {
    const host = canvasHostRef.current;
    const track = trackRef.current;
    if (!host || !track) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(240, host.clientWidth);
    const height = Math.max(320, host.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.0115);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.5, 280);
    camera.position.set(0, 11.5, 58);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    // Pause rendering when scrolled off-screen to preserve GPU for main Floorplan3D
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(track);

    // Studio Atmospheric Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const horizonGlow = new THREE.PointLight(0xfacc15, 180, 140, 1.5);
    horizonGlow.position.set(0, 22, -78);
    scene.add(horizonGlow);

    const corridorLight = new THREE.PointLight(0x38bdf8, 120, 110, 1.4);
    corridorLight.position.set(0, 18, 10);
    scene.add(corridorLight);

    // Ground architectural drafting grid
    const grid = new THREE.GridHelper(240, 48, 0x38bdf8, 0x1e293b);
    grid.position.y = 0;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.34;
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.34;
    }
    scene.add(grid);

    // Luminous central pathway strip on the ground between buildings
    const pathGeo = new THREE.PlaneGeometry(5.6, 190);
    const pathMat = new THREE.MeshBasicMaterial({
      color: 0xe5f34a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.position.set(0, 0.06, -30);
    scene.add(pathMesh);

    const centerLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.14, 65),
      new THREE.Vector3(0, 0.14, -120),
    ]);
    const centerLineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 });
    scene.add(new THREE.Line(centerLineGeo, centerLineMat));

    // Towering flanking architectural buildings (matches user's sketch!)
    const disposableTextures = [];
    const facadeCyan = createFacadeTexture('#38BDF8', 2);
    const facadeEmerald = createFacadeTexture('#10B981', 5);
    disposableTextures.push(facadeCyan, facadeEmerald);

    const towerConfigs = [
      // Near entrance canyon
      { x: -17, z: 34, w: 12, h: 36, d: 13, accent: 0x38bdf8, tex: facadeCyan },
      { x: 18, z: 30, w: 13, h: 42, d: 14, accent: 0x10b981, tex: facadeEmerald },
      // Mid canyon (tighter framing so camera threads right between them!)
      { x: -14.5, z: 8, w: 11, h: 48, d: 12, accent: 0xfacc15, tex: facadeCyan },
      { x: 14.5, z: 4, w: 10.5, h: 44, d: 13, accent: 0x38bdf8, tex: facadeCyan },
      // Central tall spire shifted slightly like the sketch's towering landmark
      { x: -20, z: -18, w: 14, h: 56, d: 15, accent: 0x10b981, tex: facadeEmerald },
      { x: 20, z: -20, w: 13, h: 52, d: 14, accent: 0x38bdf8, tex: facadeCyan },
      // Outer atrium framing towers (parted wide to reveal "TactileGrid"!)
      { x: -34, z: -48, w: 16, h: 46, d: 16, accent: 0x38bdf8, tex: facadeCyan },
      { x: 34, z: -48, w: 16, h: 50, d: 16, accent: 0xfacc15, tex: facadeEmerald },
      { x: -28, z: -84, w: 18, h: 38, d: 14, accent: 0x10b981, tex: facadeEmerald },
      { x: 28, z: -84, w: 18, h: 42, d: 14, accent: 0x38bdf8, tex: facadeCyan },
    ];

    const towers = [];
    towerConfigs.forEach((cfg, idx) => {
      const group = new THREE.Group();
      group.position.set(cfg.x, cfg.h / 2, cfg.z);

      const geo = new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d);
      const mat = new THREE.MeshStandardMaterial({
        map: cfg.tex,
        color: 0xffffff,
        roughness: 0.45,
        metalness: 0.35,
        transparent: true,
        opacity: 0.92,
        emissive: cfg.accent,
        emissiveIntensity: 0.04,
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);

      // Crisp blueprint wireframe edge overlay (Through the Frescoes sketch-to-solid cue)
      const edgeMat = new THREE.LineBasicMaterial({
        color: cfg.accent,
        transparent: true,
        opacity: 0.55,
      });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
      group.add(edges);

      // Architectural rooftop accent frame
      const crownGeo = new THREE.BoxGeometry(cfg.w * 0.62, 1.4, cfg.d * 0.62);
      const crownMat = new THREE.MeshBasicMaterial({
        color: cfg.accent,
        transparent: true,
        opacity: 0.25,
      });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = cfg.h / 2 + 0.8;
      group.add(crown);

      scene.add(group);
      towers.push({ group, mat, edgeMat, baseX: cfg.x, z: cfg.z, phase: idx * 0.7 });
    });

    // Floating luminous Wayfinding Portal Rings (Oratory of the Sun inspiration!)
    const rings = [];
    const ringZPositions = [22, -2, -28, -56];
    ringZPositions.forEach((rz, idx) => {
      const rGroup = new THREE.Group();
      rGroup.position.set(0, 11.2, rz);

      const radius = idx === 3 ? 11.5 : 8.2 + idx * 0.4;
      const ringGeo = new THREE.TorusGeometry(radius, idx === 3 ? 0.28 : 0.2, 16, 72);
      const ringColor = idx % 2 === 0 ? 0xfacc15 : 0x38bdf8;
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.78,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      rGroup.add(ringMesh);

      // Segmented beacon dots orbiting each portal ring
      const dotCount = 12;
      for (let d = 0; d < dotCount; d++) {
        const angle = (d / dotCount) * Math.PI * 2;
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xe5f34a })
        );
        dot.position.set(Math.cos(angle) * (radius + 0.65), Math.sin(angle) * (radius + 0.65), 0);
        rGroup.add(dot);
      }

      scene.add(rGroup);
      rings.push({ group: rGroup, mat: ringMat, z: rz, idx });
    });

    // Central Floating 3D Miniature Floorplan Plate inside the Reveal Atrium
    const atriumGroup = new THREE.Group();
    atriumGroup.position.set(0, 1.5, -56);

    const miniBase = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.6, 26),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.3 })
    );
    atriumGroup.add(miniBase);
    atriumGroup.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(miniBase.geometry),
        new THREE.LineBasicMaterial({ color: 0xe5f34a, transparent: true, opacity: 0.8 })
      )
    );

    const miniRooms = [
      { x: -8, z: -6, w: 7, d: 6, h: 2.8, c: 0x2563eb },
      { x: 0, z: -6, w: 7, d: 6, h: 3.1, c: 0x2563eb },
      { x: 8, z: -6, w: 6, d: 6, h: 2.6, c: 0x2563eb },
      { x: 0, z: 0.5, w: 23, d: 4, h: 0.8, c: 0x64748b },
      { x: -8.5, z: 7, w: 5.5, d: 6, h: 2.4, c: 0x10b981 },
      { x: -1.5, z: 7, w: 5.5, d: 6, h: 3.8, c: 0xf59e0b },
      { x: 6.5, z: 7, w: 7.5, d: 6, h: 2.5, c: 0x0891b2 },
    ];
    miniRooms.forEach((mr) => {
      const mGeo = new THREE.BoxGeometry(mr.w, mr.h, mr.d);
      const mMat = new THREE.MeshStandardMaterial({
        color: mr.c,
        transparent: true,
        opacity: 0.58,
        emissive: mr.c,
        emissiveIntensity: 0.32,
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.position.set(mr.x, 0.3 + mr.h / 2, mr.z);
      atriumGroup.add(mMesh);

      const mEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(mGeo),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
      );
      mEdges.position.copy(mMesh.position);
      atriumGroup.add(mEdges);
    });

    // Glowing route ribbon across miniature floorplate
    const miniCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, 2.2, 7),
      new THREE.Vector3(-8.5, 2.2, 0.5),
      new THREE.Vector3(8, 2.2, 0.5),
      new THREE.Vector3(8, 2.2, -6),
    ]);
    const miniRoute = new THREE.Mesh(
      new THREE.TubeGeometry(miniCurve, 40, 0.28, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xe5f34a })
    );
    atriumGroup.add(miniRoute);

    // Expanding tactile acoustic pulse rings beneath miniature floorplate
    const pulseRings = [0, 1].map(() => {
      const pGeo = new THREE.RingGeometry(12, 12.6, 64);
      const pMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4,
      });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      pMesh.rotation.x = -Math.PI / 2;
      pMesh.position.y = -0.2;
      atriumGroup.add(pMesh);
      return { mesh: pMesh, mat: pMat };
    });

    scene.add(atriumGroup);

    // Floating Braille dot-matrix architectural plaques flanking the atrium
    const brailleTex = createBraillePanelTexture();
    disposableTextures.push(brailleTex);
    const brailleMat = new THREE.MeshBasicMaterial({
      map: brailleTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const brailleLeft = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), brailleMat);
    brailleLeft.position.set(-16.5, 11, -46);
    brailleLeft.rotation.y = 0.48;
    scene.add(brailleLeft);

    const brailleRight = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), brailleMat);
    brailleRight.position.set(16.5, 11, -46);
    brailleRight.rotation.y = -0.48;
    scene.add(brailleRight);

    // Spatial blueprint coordinate dust particles
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 1] = 2 + Math.random() * 44;
      positions[i * 3 + 2] = 60 - Math.random() * 170;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe5f34a,
      size: 0.34,
      transparent: true,
      opacity: 0.55,
    });
    const dust = new THREE.Points(pGeo, pMat);
    scene.add(dust);

    // Subtle pointer parallax
    const onPointerMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, entry.contentRect.width);
      const h = Math.max(240, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let rafId = null;
    const startTime = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!visibleRef.current) return;

      const t = (performance.now() - startTime) / 1000;
      const targetP = prefersReduced ? 0.68 : progressRef.current;
      smoothProgressRef.current += (targetP - smoothProgressRef.current) * 0.08;
      const p = smoothProgressRef.current;

      // Camera glides straight down between the buildings -> into open atrium -> down onto floorplan
      const camZ = THREE.MathUtils.lerp(56, -40, p);
      const camY =
        p < 0.72
          ? THREE.MathUtils.lerp(10.5, 13.5, p / 0.72)
          : THREE.MathUtils.lerp(13.5, 21.5, (p - 0.72) / 0.28);
      const px = mouseRef.current.x * (prefersReduced ? 0 : 1.9);
      const py = -mouseRef.current.y * (prefersReduced ? 0 : 1.1);

      camera.position.set(px, camY + py, camZ);

      const lookZ = camZ - 32;
      const lookY = p < 0.72 ? 10.6 : THREE.MathUtils.lerp(10.6, 2.2, (p - 0.72) / 0.28);
      camera.lookAt(px * 0.45, lookY, lookZ);

      // Gentle parting of towers around the reveal phase
      const partAmount = THREE.MathUtils.smoothstep(p, 0.45, 0.85);
      towers.forEach((tw) => {
        const sign = Math.sign(tw.baseX);
        tw.group.position.x = tw.baseX + sign * partAmount * 4.5;
        const dist = Math.abs(camZ - tw.z);
        // Sketch-to-solid luminescence intensifies as camera approaches each building
        const scanGlow = Math.max(0, 1 - dist / 28);
        tw.edgeMat.opacity = 0.35 + scanGlow * 0.62;
        tw.mat.emissiveIntensity = 0.03 + scanGlow * 0.16;
      });

      // Orbit & illuminate wayfinding rings sequentially
      rings.forEach((r) => {
        r.group.rotation.z = t * (r.idx % 2 === 0 ? 0.18 : -0.14) + p * 1.4;
        const dist = Math.abs(camZ - r.z);
        r.mat.opacity = THREE.MathUtils.clamp(1.05 - dist / 75, 0.25, 0.95);
      });

      // Gently float the atrium floorplan plate & pulse tactile acoustic rings
      atriumGroup.rotation.y = Math.sin(t * 0.28) * 0.09 + (p - 0.5) * 0.35;
      pulseRings.forEach((pr, i) => {
        const cycle = (t * 0.36 + i * 0.5) % 1;
        pr.mesh.scale.setScalar(1 + cycle * 1.35);
        pr.mat.opacity = (1 - cycle) * 0.42;
      });

      brailleLeft.position.y = 11 + Math.sin(t * 1.1) * 0.45;
      brailleRight.position.y = 11 + Math.cos(t * 1.1) * 0.45;
      dust.rotation.y = t * 0.018;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      scene.traverse((obj) => {
        if (obj.geometry?.dispose) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose?.());
        }
      });
      disposableTextures.forEach((tex) => tex.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  const activeIdx = getActiveChapterIndex(progress);
  const chapter = CHAPTERS[activeIdx];
  const isRevealTitle = activeIdx === 2;

  return (
    <section
      ref={trackRef}
      aria-label="TactileGrid Interactive Architectural Flythrough"
      className="relative w-full bg-[#070B14] text-white"
      style={{ height: '340vh' }}
    >
      {/* Sticky full-bleed 3D stage */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />
        <div className="landing-vignette pointer-events-none absolute inset-0" />

        {/* Minimal Editorial Top Bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-5">
          <div className="pointer-events-auto flex items-center gap-2.5">
            <span className="grid h-8 w-8 grid-cols-2 grid-rows-2 gap-0.5 border border-[#E5F34A] bg-[#0F172A] p-1">
              <span className="bg-[#E5F34A]" />
              <span className="bg-[#38BDF8]" />
              <span className="bg-white/80" />
              <span className="bg-[#10B981]" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              TactileGrid
            </span>
            <span className="hidden rounded-full border border-white/20 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-slate-300 sm:inline-block">
              Team Santa Claude
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => jumpToProgress(0.68)}
              className="hidden cursor-pointer font-mono text-xs text-slate-200 transition hover:text-[#E5F34A] sm:inline-block"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={handleEnterStudio}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5F34A]/70 bg-[#0F172A]/85 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#E5F34A] backdrop-blur transition hover:bg-[#E5F34A] hover:text-[#070B14]"
            >
              <Compass className="h-3.5 w-3.5" />
              Open Studio
            </button>
          </div>
        </div>

        {/* Dynamic Editorial Story Overlay */}
        <div
          className={`pointer-events-none absolute inset-0 z-10 flex px-5 sm:px-10 ${
            isRevealTitle
              ? 'items-center justify-center text-center'
              : 'items-center justify-start pb-20 sm:pb-12'
          }`}
        >
          <div key={chapter.id} className={`tg-enter ${isRevealTitle ? 'max-w-2xl' : 'max-w-lg'}`}>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/40 bg-[#070B14]/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5F34A] backdrop-blur sm:text-[11px]">
              <Sparkles className="h-3 w-3" />
              {chapter.eyebrow}
            </div>

            <h1
              className={`font-display font-bold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(7,11,20,0.9)] ${
                isRevealTitle
                  ? 'text-5xl leading-[0.95] sm:text-7xl lg:text-8xl'
                  : 'text-4xl leading-[1.02] sm:text-5xl lg:text-6xl'
              }`}
            >
              {isRevealTitle ? (
                <>
                  Tactile<span className="text-[#E5F34A]">Grid</span>
                </>
              ) : (
                chapter.title
              )}
            </h1>

            <p
              className={`mt-4 text-sm leading-relaxed text-slate-200/95 drop-shadow-[0_2px_14px_rgba(7,11,20,0.95)] sm:text-base ${
                isRevealTitle ? 'mx-auto max-w-xl' : 'max-w-md'
              }`}
            >
              {chapter.body}
            </p>

            {(activeIdx === 0 || activeIdx === 3) && (
              <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-2.5">
                {activeIdx === 0 ? (
                  <button
                    type="button"
                    onClick={toggleAutoFly}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 font-mono text-xs font-bold text-[#070B14] shadow-lg transition hover:bg-[#E5F34A]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Start the Flight
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnterStudio}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#E5F34A] px-5 py-2.5 font-mono text-xs font-bold text-[#070B14] shadow-lg transition hover:bg-white"
                  >
                    Enter Interactive Studio
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEnterStudio}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-[#070B14]/60 px-4 py-2.5 font-mono text-xs font-semibold text-white backdrop-blur transition hover:border-[#E5F34A] hover:text-[#E5F34A]"
                >
                  Skip to App
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Scrubber & Auto-Fly Pill (Through the Frescoes / Oratory of the Sun style) */}
        <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-5 sm:px-8 sm:pb-6">
          <div className="mx-auto max-w-6xl">
            {/* Thin progress timeline */}
            <div className="relative mb-3 h-[2px] w-full overflow-hidden bg-white/20">
              <div
                className="h-full bg-[#E5F34A] transition-[width] duration-75"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Clickable chapter links */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-x-6">
                {CHAPTERS.map((ch, idx) => {
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToProgress(ch.stop)}
                      className={`cursor-pointer font-display text-xs tracking-tight transition sm:text-sm ${
                        active ? 'font-bold text-white' : 'font-normal text-white/45 hover:text-white/80'
                      }`}
                    >
                      <span className="mr-1 font-mono text-[10px] text-[#E5F34A]">
                        0{idx + 1}
                      </span>
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              {/* Rounded pill Auto-Fly / Pause button */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAutoFly}
                  aria-label={autoFlying ? 'Pause camera flythrough' : 'Auto-fly camera through buildings'}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 font-display text-xs font-bold text-[#070B14] shadow-xl transition hover:bg-[#E5F34A] sm:px-5 sm:text-sm"
                >
                  {autoFlying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-current" />
                      pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      auto-fly
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}