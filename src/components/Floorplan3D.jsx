import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass, Layers, RotateCcw } from 'lucide-react';

const SCALE = 0.08;

const TYPE_STYLE = {
  room: { pad: 0xdbeafe, wall: 0x2563eb, wallOpacity: 0.42, wallH: 6.2, edge: 0x1e3a8a, wallThick: 0.9 },
  corridor: { pad: 0xe2e8f0, wall: 0x64748b, wallOpacity: 0.3, wallH: 1.15, edge: 0x475569, wallThick: 0.55 },
  exit: { pad: 0xa7f3d0, wall: 0x10b981, wallOpacity: 0.56, wallH: 4.8, edge: 0x065f46, wallThick: 0.9 },
  stairs: { pad: 0xfde68a, wall: 0xf59e0b, wallOpacity: 0.58, wallH: 5.6, edge: 0x92400e, wallThick: 0.85 },
  elevator: { pad: 0xfcd34d, wall: 0xd97706, wallOpacity: 0.65, wallH: 7.4, edge: 0x78350f, wallThick: 0.95 },
  restroom: { pad: 0xa5f3fc, wall: 0x0891b2, wallOpacity: 0.52, wallH: 5.2, edge: 0x155e75, wallThick: 0.85 },
};

const LEGEND_ITEMS = [
  { key: 'room', label: 'Room', swatch: '#2563EB' },
  { key: 'corridor', label: 'Corridor', swatch: '#94A3B8' },
  { key: 'exit', label: 'Exit / Start', swatch: '#10B981' },
  { key: 'stairs', label: 'Stairs / Lift', swatch: '#F59E0B' },
  { key: 'restroom', label: 'Restroom', swatch: '#0891B2' },
];

const CAMERA_PRESETS = {
  isometric: { pos: new THREE.Vector3(56, 58, 66), target: new THREE.Vector3(0, 0, 0) },
  topDown: { pos: new THREE.Vector3(0, 108, 0.01), target: new THREE.Vector3(0, 0, 0) },
  reset: { pos: new THREE.Vector3(48, 52, 64), target: new THREE.Vector3(0, 0, 0) },
};

function createLabelSprite(text, tagText, accentHex) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = 2;
  const padX = 16;
  const fontMain = '700 22px "Space Grotesk", system-ui, sans-serif';
  const fontTag = '600 13px "JetBrains Mono", monospace';

  ctx.font = fontMain;
  const mainW = ctx.measureText(text).width;
  ctx.font = fontTag;
  const tagW = tagText ? ctx.measureText(tagText).width + 18 : 0;

  const boxW = Math.max(110, Math.ceil(mainW + tagW + padX * 2));
  const boxH = 44;

  canvas.width = boxW * dpr;
  canvas.height = boxH * dpr;
  ctx.scale(dpr, dpr);

  const r = 6;
  ctx.fillStyle = tagText ? '#141B2D' : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = tagText ? accentHex : '#141B2D';
  ctx.lineWidth = tagText ? 2.5 : 1.5;

  ctx.beginPath();
  ctx.moveTo(r, 1);
  ctx.lineTo(boxW - r, 1);
  ctx.quadraticCurveTo(boxW - 1, 1, boxW - 1, r);
  ctx.lineTo(boxW - 1, boxH - r);
  ctx.quadraticCurveTo(boxW - 1, boxH - 1, boxW - r, boxH - 1);
  ctx.lineTo(r, boxH - 1);
  ctx.quadraticCurveTo(1, boxH - 1, 1, boxH - r);
  ctx.lineTo(1, r);
  ctx.quadraticCurveTo(1, 1, r, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(padX - 4, boxH / 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = fontMain;
  ctx.fillStyle = tagText ? '#FFFFFF' : '#141B2D';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, padX + 7, boxH / 2 + 0.5);

  if (tagText) {
    ctx.font = fontTag;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'right';
    ctx.fillText(tagText, boxW - padX + 4, boxH / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  const worldScale = 0.082;
  sprite.scale.set(boxW * worldScale, boxH * worldScale, 1);
  sprite.renderOrder = 20;
  return { sprite };
}

function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
        if (typeof m.dispose === 'function') m.dispose();
      });
    }
  });
  while (group.children.length > 0) group.remove(group.children[0]);
}

export default function Floorplan3D({
  floorplan,
  startRoomId,
  endRoomId,
  activeRoute = [],
  onSelectRoom,
}) {
  const containerRef = useRef(null);
  const onSelectRoomRef = useRef(onSelectRoom);
  const [hoveredRoom, setHoveredRoom] = useState(null);
  const [activeView, setActiveView] = useState('isometric');

  const sceneRefs = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    roomsGroup: null,
    routeGroup: null,
    pickables: [],
    roomMeshes: new Map(),
    routeCurve: null,
    beacon: null,
    beaconRing: null,
    camGoal: null,
    targetGoal: null,
    hoveredId: null,
    rafId: null,
    clockStart: 0,
  });

  useEffect(() => {
    onSelectRoomRef.current = onSelectRoom;
  }, [onSelectRoom]);

  const animateCameraTo = useCallback((presetKey) => {
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.reset;
    sceneRefs.current.camGoal = preset.pos.clone();
    sceneRefs.current.targetGoal = preset.target.clone();
    setActiveView(presetKey);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(260, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xefeae0);
    scene.fog = new THREE.Fog(0xefeae0, 140, 290);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 450);
    camera.position.copy(CAMERA_PRESETS.isometric.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minDistance = 24;
    controls.maxDistance = 175;
    controls.panSpeed = 0.9;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.05);
    hemiLight.position.set(0, 80, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffcf5, 0.95);
    dirLight.position.set(42, 74, 48);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 200;
    const d = 58;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    rimLight.position.set(-50, 30, -40);
    scene.add(rimLight);

    const plateGeo = new THREE.BoxGeometry(88, 1.6, 88);
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.9, metalness: 0.02 });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = -0.95;
    plate.receiveShadow = true;
    scene.add(plate);

    const plateEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(plateGeo),
      new THREE.LineBasicMaterial({ color: 0x141b2d, transparent: true, opacity: 0.45 })
    );
    plateEdges.position.copy(plate.position);
    scene.add(plateEdges);

    const grid = new THREE.GridHelper(84, 21, 0x94a3b8, 0xd6d1c7);
    grid.position.y = -0.08;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.55;
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.55;
    }
    scene.add(grid);

    const northShape = new THREE.Shape();
    northShape.moveTo(0, 3.2);
    northShape.lineTo(-1.8, -1.6);
    northShape.lineTo(1.8, -1.6);
    northShape.closePath();
    const northGeo = new THREE.ShapeGeometry(northShape);
    const northMat = new THREE.MeshBasicMaterial({ color: 0x141b2d, side: THREE.DoubleSide });
    const northArrow = new THREE.Mesh(northGeo, northMat);
    northArrow.rotation.x = -Math.PI / 2;
    northArrow.position.set(0, -0.05, -42.5);
    scene.add(northArrow);

    const roomsGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    scene.add(roomsGroup);
    scene.add(routeGroup);

    const state = sceneRefs.current;
    state.scene = scene;
    state.camera = camera;
    state.renderer = renderer;
    state.controls = controls;
    state.roomsGroup = roomsGroup;
    state.routeGroup = routeGroup;
    state.clockStart = performance.now();

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let isPointerDown = false;

    const updateNdc = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const setHoverVisual = (nextId) => {
      if (state.hoveredId === nextId) return;
      if (state.hoveredId && state.roomMeshes.has(state.hoveredId)) {
        const prevEntry = state.roomMeshes.get(state.hoveredId);
        prevEntry.padMat.emissiveIntensity = prevEntry.baseEmissiveIntensity;
        prevEntry.wallMat.opacity = prevEntry.baseWallOpacity;
      }
      state.hoveredId = nextId;
      if (nextId && state.roomMeshes.has(nextId)) {
        const nextEntry = state.roomMeshes.get(nextId);
        nextEntry.padMat.emissiveIntensity = Math.max(nextEntry.baseEmissiveIntensity, 0.28);
        nextEntry.wallMat.opacity = Math.min(0.92, nextEntry.baseWallOpacity + 0.22);
        renderer.domElement.style.cursor = 'pointer';
        setHoveredRoom(nextEntry.room);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredRoom(null);
      }
    };

    const onPointerDown = (e) => {
      isPointerDown = true;
      downX = e.clientX;
      downY = e.clientY;
      state.camGoal = null;
      state.targetGoal = null;
    };

    const onPointerMove = (e) => {
      if (state.pickables.length === 0) return;
      if (isPointerDown && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      updateNdc(e);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(state.pickables, false);
      if (hits.length > 0) setHoverVisual(hits[0].object.userData?.room?.id || null);
      else setHoverVisual(null);
    };

    const onPointerUp = (e) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (state.pickables.length === 0) return;
      updateNdc(e);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(state.pickables, false);
      if (hits.length > 0) {
        const room = hits[0].object.userData?.room;
        if (room && typeof onSelectRoomRef.current === 'function') onSelectRoomRef.current(room);
      }
    };

    const onPointerLeave = () => {
      isPointerDown = false;
      setHoverVisual(null);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, entry.contentRect.width);
      const h = Math.max(220, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const animate = () => {
      state.rafId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - state.clockStart) / 1000;

      if (state.camGoal && state.targetGoal) {
        camera.position.lerp(state.camGoal, 0.11);
        controls.target.lerp(state.targetGoal, 0.11);
        if (
          camera.position.distanceTo(state.camGoal) < 0.25 &&
          controls.target.distanceTo(state.targetGoal) < 0.15
        ) {
          camera.position.copy(state.camGoal);
          controls.target.copy(state.targetGoal);
          state.camGoal = null;
          state.targetGoal = null;
        }
      }

      if (state.beacon && state.routeCurve) {
        const t = (elapsed * 0.22) % 1;
        const pos = state.routeCurve.getPointAt(t);
        state.beacon.position.copy(pos);
        state.beacon.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.16);
        if (state.beaconRing) {
          state.beaconRing.position.set(pos.x, pos.y - 0.12, pos.z);
          const prog = (elapsed * 1.4) % 1;
          state.beaconRing.scale.setScalar(1 + prog * 1.35);
          state.beaconRing.material.opacity = Math.max(0, 0.65 * (1 - prog));
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      disposeGroup(roomsGroup);
      disposeGroup(routeGroup);
      plateGeo.dispose();
      plateMat.dispose();
      plateEdges.geometry.dispose();
      plateEdges.material.dispose();
      northGeo.dispose();
      northMat.dispose();
      grid.geometry?.dispose();
      if (Array.isArray(grid.material)) grid.material.forEach((m) => m.dispose());
      else grid.material?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const state = sceneRefs.current;
    if (!state.roomsGroup) return;

    disposeGroup(state.roomsGroup);
    state.pickables = [];
    state.roomMeshes.clear();
    state.hoveredId = null;

    if (!floorplan || !Array.isArray(floorplan.rooms) || floorplan.rooms.length === 0) return;

    const gw = floorplan.gridWidth || 1000;
    const gh = floorplan.gridHeight || 1000;

    floorplan.rooms.forEach((room) => {
      if (!room) return;
      const style = TYPE_STYLE[room.type] || TYPE_STYLE.room;
      const isStart = room.id === startRoomId;
      const isEnd = room.id === endRoomId;

      const w = Math.max(2, room.width * SCALE);
      const d = Math.max(2, room.height * SCALE);
      const cx = (room.x + room.width / 2 - gw / 2) * SCALE;
      const cz = (room.y + room.height / 2 - gh / 2) * SCALE;

      const roomGroup = new THREE.Group();
      roomGroup.position.set(cx, 0, cz);

      const padH = room.type === 'corridor' ? 0.45 : 0.72;
      const padGeo = new THREE.BoxGeometry(w, padH, d);
      const baseEmissiveIntensity = isStart || isEnd ? 0.34 : 0.03;

      const padMat = new THREE.MeshStandardMaterial({
        color: isStart ? 0x6ee7b7 : isEnd ? 0xfcd34d : style.pad,
        roughness: 0.55,
        metalness: 0.05,
        emissive: isStart ? 0x10b981 : isEnd ? 0xf59e0b : style.wall,
        emissiveIntensity: baseEmissiveIntensity,
      });

      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.y = padH / 2;
      padMesh.receiveShadow = true;
      padMesh.castShadow = true;
      padMesh.userData = { room };
      roomGroup.add(padMesh);
      state.pickables.push(padMesh);

      const padOutline = new THREE.LineSegments(
        new THREE.EdgesGeometry(padGeo),
        new THREE.LineBasicMaterial({
          color: isStart ? 0x047857 : isEnd ? 0xb45309 : 0x141b2d,
          transparent: true,
          opacity: isStart || isEnd ? 0.95 : 0.5,
        })
      );
      padOutline.position.copy(padMesh.position);
      roomGroup.add(padOutline);

      const wallH = isStart || isEnd ? Math.max(style.wallH, 5.2) : style.wallH;
      const wt = Math.min(style.wallThick, w * 0.16, d * 0.16);
      const wallColor = isStart ? 0x10b981 : isEnd ? 0xf97316 : style.wall;
      const baseWallOpacity = isStart || isEnd ? 0.68 : style.wallOpacity;

      const wallMat = new THREE.MeshStandardMaterial({
        color: wallColor,
        transparent: true,
        opacity: baseWallOpacity,
        roughness: 0.42,
        metalness: 0.08,
        emissive: isStart || isEnd ? wallColor : 0x000000,
        emissiveIntensity: isStart || isEnd ? 0.25 : 0,
      });

      const edgeMat = new THREE.LineBasicMaterial({
        color: isStart ? 0x064e3b : isEnd ? 0x7c2d12 : style.edge,
        transparent: true,
        opacity: 0.72,
      });

      [
        { gw: w, gd: wt, px: 0, pz: -d / 2 + wt / 2 },
        { gw: w, gd: wt, px: 0, pz: d / 2 - wt / 2 },
        { gw: wt, gd: Math.max(0.4, d - wt * 2), px: -w / 2 + wt / 2, pz: 0 },
        { gw: wt, gd: Math.max(0.4, d - wt * 2), px: w / 2 - wt / 2, pz: 0 },
      ].forEach((spec) => {
        const wGeo = new THREE.BoxGeometry(spec.gw, wallH, spec.gd);
        const wMesh = new THREE.Mesh(wGeo, wallMat);
        wMesh.position.set(spec.px, padH + wallH / 2, spec.pz);
        wMesh.castShadow = room.type !== 'corridor';
        wMesh.receiveShadow = true;
        wMesh.userData = { room };
        roomGroup.add(wMesh);
        const wEdges = new THREE.LineSegments(new THREE.EdgesGeometry(wGeo), edgeMat);
        wEdges.position.copy(wMesh.position);
        roomGroup.add(wEdges);
      });

      if (room.type === 'stairs') {
        const stepCount = 5;
        for (let s = 0; s < stepCount; s++) {
          const stepH = (wallH * 0.52 * (s + 1)) / stepCount;
          const stepDepth = Math.max(0.8, (d - wt * 2) / stepCount);
          const sGeo = new THREE.BoxGeometry(Math.max(1, w - wt * 2.5), stepH, stepDepth * 0.92);
          const sMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
          const sMesh = new THREE.Mesh(sGeo, sMat);
          sMesh.position.set(0, padH + stepH / 2, -d / 2 + wt + stepDepth * (s + 0.5));
          roomGroup.add(sMesh);
        }
      }

      if (isStart || isEnd) {
        const haloGeo = new THREE.RingGeometry(Math.min(w, d) * 0.34, Math.min(w, d) * 0.44, 32);
        const haloMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf97316,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = padH + 0.25;
        roomGroup.add(halo);
      }

      const accentHex = isStart
        ? '#10B981'
        : isEnd
          ? '#F97316'
          : `#${style.wall.toString(16).padStart(6, '0')}`;
      const tag = isStart ? 'START' : isEnd ? 'DEST' : '';
      const shortName = room.name.length > 18 ? `${room.name.slice(0, 16)}…` : room.name;
      const { sprite } = createLabelSprite(shortName, tag, accentHex);
      sprite.position.set(0, padH + wallH + 3.4, 0);
      roomGroup.add(sprite);

      state.roomsGroup.add(roomGroup);
      state.roomMeshes.set(room.id, { room, padMat, wallMat, baseEmissiveIntensity, baseWallOpacity });
    });
  }, [floorplan, startRoomId, endRoomId]);

  useEffect(() => {
    const state = sceneRefs.current;
    if (!state.routeGroup) return;

    disposeGroup(state.routeGroup);
    state.routeCurve = null;
    state.beacon = null;
    state.beaconRing = null;

    if (!floorplan || !Array.isArray(activeRoute) || activeRoute.length < 2) return;

    const gw = floorplan.gridWidth || 1000;
    const gh = floorplan.gridHeight || 1000;
    const pts = activeRoute
      .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
      .map((p) => new THREE.Vector3((p.x - gw / 2) * SCALE, 2.9, (p.y - gh / 2) * SCALE));

    if (pts.length < 2) return;

    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.25);
    state.routeCurve = curve;

    const segments = Math.max(36, pts.length * 16);
    const tubeGeo = new THREE.TubeGeometry(curve, segments, 0.72, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xe5f34a,
      emissive: 0x2563eb,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.1,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.renderOrder = 6;
    state.routeGroup.add(tubeMesh);

    const glowGeo = new THREE.TubeGeometry(curve, segments, 1.38, 10, false);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.renderOrder = 5;
    state.routeGroup.add(glowMesh);

    const startPin = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.65 })
    );
    startPin.position.copy(pts[0]);
    state.routeGroup.add(startPin);

    const endPin = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.85, 0),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.75 })
    );
    endPin.position.set(pts[pts.length - 1].x, pts[pts.length - 1].y + 0.8, pts[pts.length - 1].z);
    state.routeGroup.add(endPin);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xe5f34a })
    );
    beacon.position.copy(pts[0]);
    beacon.renderOrder = 10;
    state.routeGroup.add(beacon);
    state.beacon = beacon;

    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.65, 24),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.copy(pts[0]);
    state.routeGroup.add(beaconRing);
    state.beaconRing = beaconRing;
  }, [floorplan, activeRoute]);

  const hasRooms = Boolean(floorplan?.rooms?.length);

  return (
    <div className="relative w-full h-full min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] bg-[#EFEAE0] select-none overflow-hidden rounded-sm">
      <div
        ref={containerRef}
        className="w-full h-full touch-none"
        role="img"
        aria-label={
          hasRooms
            ? `Interactive 3D architectural model of ${floorplan.name}. Drag to orbit, scroll or pinch to zoom, tap any room to select.`
            : 'Empty 3D floorplan viewport'
        }
      />

      {!hasRooms && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/95 border border-[#141B2D] px-4 py-3 text-sm font-mono text-[#141B2D]">
            No floorplan zones loaded yet.
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 bg-white/95 border border-[#141B2D] px-2.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wide text-[#141B2D] shadow-[2px_2px_0_#141B2D]">
          <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
          {floorplan?.shortLabel || '3D View'}
        </span>
        {hoveredRoom && (
          <span className="inline-flex items-center gap-1.5 bg-[#141B2D] text-[#E5F34A] border border-[#141B2D] px-2.5 py-1 text-[11px] font-mono">
            {hoveredRoom.name} · {hoveredRoom.type}
          </span>
        )}
      </div>

      <div className="absolute top-3 right-3 flex flex-col sm:flex-row gap-1.5" role="group" aria-label="3D camera views">
        <button
          type="button"
          onClick={() => animateCameraTo('isometric')}
          aria-pressed={activeView === 'isometric'}
          className={`arch-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold cursor-pointer ${
            activeView === 'isometric' ? 'bg-[#141B2D] text-[#E5F34A]' : 'bg-white/95 text-[#141B2D] hover:bg-[#E5F34A]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Isometric</span>
          <span className="sm:hidden">Iso</span>
        </button>
        <button
          type="button"
          onClick={() => animateCameraTo('topDown')}
          aria-pressed={activeView === 'topDown'}
          className={`arch-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold cursor-pointer ${
            activeView === 'topDown' ? 'bg-[#141B2D] text-[#E5F34A]' : 'bg-white/95 text-[#141B2D] hover:bg-[#E5F34A]'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Top-Down</span>
          <span className="sm:hidden">Top</span>
        </button>
        <button
          type="button"
          onClick={() => animateCameraTo('reset')}
          aria-label="Reset 3D camera view"
          className="arch-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold bg-white/95 text-[#141B2D] hover:bg-[#E5F34A] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset View</span>
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-white/92 backdrop-blur-sm border border-[#141B2D] px-2.5 py-1.5 text-[10px] sm:text-[11px] font-mono text-[#141B2D]">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 border border-[#141B2D]/40 inline-block" style={{ backgroundColor: item.swatch }} />
              {item.label}
            </span>
          ))}
        </div>
        <span className="hidden md:inline-block bg-white/90 border border-[#141B2D] px-2 py-1 text-[10px] font-mono text-[#475569]">
          Drag orbit · Scroll zoom · Tap room
        </span>
      </div>
    </div>
  );
}