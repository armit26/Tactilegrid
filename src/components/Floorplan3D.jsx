import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass, Eye, Layers, Maximize2, Minimize2, Pause, Play, RotateCcw, Video } from 'lucide-react';
import {
  CAMERA_PRESETS,
  LEGEND_ITEMS,
  SCALE,
  TYPE_STYLE,
  WALL_MODES,
  createLabelSprite,
  disposeGroup,
} from './floorplan3dHelpers';
import {
  createExitSignTexture,
  createTactileStripTexture,
  createTileTexture,
  createWindowGridTexture,
} from './floorplan3dTextures';
import {
  animateWalker,
  createWalkerCharacter,
  populateRoomArchitecture,
  populateSiteLandscape,
} from './floorplan3dActors';

const BLENDER_VIEWS = {
  ...CAMERA_PRESETS,
  front: { pos: new THREE.Vector3(0, 26, 78), target: new THREE.Vector3(0, 2, 0) },
  side: { pos: new THREE.Vector3(78, 26, 0), target: new THREE.Vector3(0, 2, 0) },
};

export default function Floorplan3D({
  floorplan,
  startRoomId,
  endRoomId,
  activeRoute = [],
  onSelectRoom,
}) {
  const viewportRef = useRef(null);
  const containerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.();
  }, []);
  const onSelectRoomRef = useRef(onSelectRoom);
  const [hoveredRoom, setHoveredRoom] = useState(null);
  const [focusedRoomId, setFocusedRoomId] = useState(null);
  const [activeView, setActiveView] = useState('isometric');
  const [wallMode, setWallMode] = useState('solid');
  const [isWalking, setIsWalking] = useState(false);
  const [followCam, setFollowCam] = useState(false);
  const [walkProgress, setWalkProgress] = useState(0);

  const wallModeRef = useRef(wallMode);
  const isWalkingRef = useRef(isWalking);
  const followCamRef = useRef(followCam);
  const focusedIdRef = useRef(focusedRoomId);
  const keysRef = useRef(new Set());

  useEffect(() => { onSelectRoomRef.current = onSelectRoom; }, [onSelectRoom]);
  useEffect(() => { wallModeRef.current = wallMode; }, [wallMode]);
  useEffect(() => { isWalkingRef.current = isWalking; }, [isWalking]);
  useEffect(() => { followCamRef.current = followCam; }, [followCam]);
  useEffect(() => { focusedIdRef.current = focusedRoomId; }, [focusedRoomId]);

  const sceneRefs = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    roomsGroup: null,
    routeGroup: null,
    siteGroup: null,
    textures: null,
    pickables: [],
    roomMeshes: new Map(),
    labels: [],
    routeCurve: null,
    walker: null,
    walkT: 0,
    lastFrame: 0,
    lastHudSync: 0,
    camGoal: null,
    targetGoal: null,
    hoveredId: null,
    rafId: null,
    clockStart: 0,
  });

  const animateCameraTo = useCallback((presetKey) => {
    const preset = BLENDER_VIEWS[presetKey] || BLENDER_VIEWS.reset;
    sceneRefs.current.camGoal = preset.pos.clone();
    sceneRefs.current.targetGoal = preset.target.clone();
    setActiveView(presetKey);
    if (presetKey === 'reset') {
      setFocusedRoomId(null);
      setFollowCam(false);
    }
  }, []);

  const toggleWalkRoute = useCallback(() => {
    const state = sceneRefs.current;
    if (!state.routeCurve) return;
    setIsWalking((prev) => {
      const next = !prev;
      if (next && state.walkT >= 0.995) {
        state.walkT = 0;
        setWalkProgress(0);
      }
      if (next) {
        state.camGoal = null;
        state.targetGoal = null;
      }
      return next;
    });
  }, []);

  const restartWalk = useCallback(() => {
    const state = sceneRefs.current;
    if (!state.routeCurve) return;
    state.walkT = 0;
    setWalkProgress(0);
    setIsWalking(true);
  }, []);

  const applyWallModeVisuals = useCallback((modeId) => {
    const cfg = WALL_MODES.find((m) => m.id === modeId) || WALL_MODES[0];
    sceneRefs.current.roomMeshes.forEach((entry) => {
      const scaleY = entry.room.type === 'corridor' ? Math.max(0.5, cfg.mult) : cfg.mult;
      entry.wallHolder.scale.y = scaleY;
      entry.baseWallOpacity =
        modeId === 'xray'
          ? Math.max(0.11, entry.rawWallOpacity * cfg.opScale)
          : Math.min(0.92, entry.rawWallOpacity * cfg.opScale);
      entry.wallMat.opacity = entry.baseWallOpacity;
      entry.edgeMat.opacity = modeId === 'xray' ? 0.96 : 0.72;
      if (entry.labelSprite) {
        entry.labelSprite.position.y = entry.padH + entry.baseWallH * scaleY + 2.8 + entry.staggerY;
      }
    });
  }, []);

  useEffect(() => { applyWallModeVisuals(wallMode); }, [wallMode, applyWallModeVisuals]);

  // Blender-style keyboard shortcuts (WASD/QE fly, 1/3/7/0 views, Space walk)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();

      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        keysRef.current.add(k);
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
        return;
      }
      if (k === '1') animateCameraTo('front');
      else if (k === '3') animateCameraTo('side');
      else if (k === '7') animateCameraTo('topDown');
      else if (k === '0' || k === 'r') animateCameraTo('reset');
      else if (k === ' ') {
        e.preventDefault();
        toggleWalkRoute();
      }
    };
    const onKeyUp = (e) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [animateCameraTo, toggleWalkRoute]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae4d6);
    scene.fog = new THREE.Fog(0xeae4d6, 150, 310);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 460);
    camera.position.copy(BLENDER_VIEWS.isometric.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Blender-style OrbitControls: Left or Middle drag orbits, Right drag pans, Wheel zooms!
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 12;
    controls.maxDistance = 185;
    controls.panSpeed = 1.05;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.18);
    hemiLight.position.set(0, 90, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.15);
    keyLight.position.set(48, 86, 52);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 230;
    const d = 62;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 2.5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.48);
    rimLight.position.set(-56, 36, -46);
    scene.add(rimLight);

    const warmBounce = new THREE.DirectionalLight(0xfde68a, 0.25);
    warmBounce.position.set(20, 14, -55);
    scene.add(warmBounce);

    // Museum-grade architectural maquette plinth + lawn apron
    const plinthGeo = new THREE.BoxGeometry(96, 2.4, 96);
    const plinth = new THREE.Mesh(
      plinthGeo,
      new THREE.MeshStandardMaterial({ color: 0xd8d1c2, roughness: 0.92 })
    );
    plinth.position.y = -2.1;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const plateGeo = new THREE.BoxGeometry(90, 1.2, 90);
    const plate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.88 })
    );
    plate.position.y = -0.68;
    plate.receiveShadow = true;
    scene.add(plate);

    const plateEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(plateGeo),
      new THREE.LineBasicMaterial({ color: 0x141b2d, transparent: true, opacity: 0.55 })
    );
    plateEdges.position.copy(plate.position);
    scene.add(plateEdges);

    const majorGrid = new THREE.GridHelper(84, 14, 0x64748b, 0xd8d3c8);
    majorGrid.position.y = -0.05;
    if (Array.isArray(majorGrid.material)) {
      majorGrid.material.forEach((m) => { m.transparent = true; m.opacity = 0.45; });
    } else {
      majorGrid.material.transparent = true;
      majorGrid.material.opacity = 0.45;
    }
    scene.add(majorGrid);

    const northShape = new THREE.Shape();
    northShape.moveTo(0, 3.6);
    northShape.lineTo(-1.8, -1.6);
    northShape.lineTo(1.8, -1.6);
    northShape.closePath();
    const northArrow = new THREE.Mesh(
      new THREE.ShapeGeometry(northShape),
      new THREE.MeshBasicMaterial({ color: 0x141b2d, side: THREE.DoubleSide })
    );
    northArrow.rotation.x = -Math.PI / 2;
    northArrow.position.set(0, 0.02, -43.2);
    scene.add(northArrow);

    const siteGroup = populateSiteLandscape(scene);

    // Shared procedural architectural textures
    const textures = {
      roomTile: createTileTexture('#DBEAFE', '#93C5FD', 3, 3),
      corridorTile: createTileTexture('#E2E8F0', '#CBD5E1', 6, 2),
      restroomTile: createTileTexture('#CFFAFE', '#67E8F9', 3, 3),
      exitTile: createTileTexture('#A7F3D0', '#6EE7B7', 2, 2),
      tactileStripTex: createTactileStripTexture(),
      windowTex: createWindowGridTexture('#1E3A8A'),
      exitSignTex: createExitSignTexture(),
    };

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
    state.siteGroup = siteGroup;
    state.textures = textures;
    state.clockStart = performance.now();
    state.lastFrame = performance.now();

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
        if (prevEntry.hoverOutline) prevEntry.hoverOutline.visible = false;
      }
      state.hoveredId = nextId;
      if (nextId && state.roomMeshes.has(nextId)) {
        const nextEntry = state.roomMeshes.get(nextId);
        nextEntry.padMat.emissiveIntensity = Math.max(nextEntry.baseEmissiveIntensity, 0.34);
        nextEntry.wallMat.opacity = Math.min(0.92, nextEntry.baseWallOpacity + 0.25);
        if (nextEntry.hoverOutline) nextEntry.hoverOutline.visible = true;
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
      setFollowCam(false);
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
        if (room) {
          const entry = state.roomMeshes.get(room.id);
          if (entry) {
            const target = entry.worldCenter.clone();
            target.y = 2.4;
            const span = Math.max(entry.worldW, entry.worldD, 14);
            state.camGoal = new THREE.Vector3(
              target.x + span * 1.12,
              Math.max(20, span * 1.24),
              target.z + span * 1.32
            );
            state.targetGoal = target;
            setFocusedRoomId(room.id);
            setActiveView('focus');
          }
          if (typeof onSelectRoomRef.current === 'function') onSelectRoomRef.current(room);
        }
      }
    };

    const onPointerLeave = () => { isPointerDown = false; setHoverVisual(null); };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, entry.contentRect.width);
      const h = Math.max(240, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const proj = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const moveVec = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();

    const animate = () => {
      state.rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
      state.lastFrame = now;
      const elapsed = (now - state.clockStart) / 1000;

      // Blender-style WASD / Arrow / Q-E free fly navigation
      const keys = keysRef.current;
      if (keys.size > 0) {
        const sprint = keys.has('shift') ? 2.2 : 1.0;
        const speed = 34 * sprint * dt;
        camera.getWorldDirection(fwd);
        fwd.y = 0;
        if (fwd.lengthSq() > 0.0001) fwd.normalize();
        right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
        moveVec.set(0, 0, 0);
        if (keys.has('w') || keys.has('arrowup')) moveVec.addScaledVector(fwd, speed);
        if (keys.has('s') || keys.has('arrowdown')) moveVec.addScaledVector(fwd, -speed);
        if (keys.has('d') || keys.has('arrowright')) moveVec.addScaledVector(right, speed);
        if (keys.has('a') || keys.has('arrowleft')) moveVec.addScaledVector(right, -speed);
        if (keys.has('e')) moveVec.y += speed * 0.7;
        if (keys.has('q')) moveVec.y -= speed * 0.7;

        if (moveVec.lengthSq() > 0) {
          camera.position.add(moveVec);
          controls.target.add(moveVec);
          camera.position.y = Math.max(4, Math.min(140, camera.position.y));
          state.camGoal = null;
          state.targetGoal = null;
        }
      }

      if (state.camGoal && state.targetGoal) {
        camera.position.lerp(state.camGoal, 0.095);
        controls.target.lerp(state.targetGoal, 0.095);
        if (
          camera.position.distanceTo(state.camGoal) < 0.22 &&
          controls.target.distanceTo(state.targetGoal) < 0.14
        ) {
          camera.position.copy(state.camGoal);
          controls.target.copy(state.targetGoal);
          state.camGoal = null;
          state.targetGoal = null;
        }
      }

      // Articulated 3D Person Walking along activeRoute
      if (state.walker && state.routeCurve) {
        const activelyWalking = isWalkingRef.current;
        if (activelyWalking) {
          state.walkT = Math.min(1, state.walkT + dt * 0.13);
          if (state.walkT >= 1) {
            isWalkingRef.current = false;
            setIsWalking(false);
          }
        }

        const t = THREE.MathUtils.clamp(state.walkT, 0, 1);
        const pos = state.routeCurve.getPointAt(t);
        state.routeCurve.getTangentAt(Math.min(0.999, t), tangent);

        state.walker.position.set(pos.x, 0.76, pos.z);
        lookTarget.set(pos.x + tangent.x * 5, 0.76, pos.z + tangent.z * 5);
        state.walker.lookAt(lookTarget);

        animateWalker(state.walker, dt, elapsed, activelyWalking);

        if (activelyWalking && followCamRef.current) {
          const chasePos = new THREE.Vector3(
            pos.x - tangent.x * 16,
            12.5,
            pos.z - tangent.z * 16
          );
          const chaseLook = new THREE.Vector3(pos.x + tangent.x * 7, 3.0, pos.z + tangent.z * 7);
          camera.position.lerp(chasePos, 0.085);
          controls.target.lerp(chaseLook, 0.1);
        }

        if (now - state.lastHudSync > 80) {
          state.lastHudSync = now;
          setWalkProgress(Math.round(t * 100));
        }
      }

      controls.update();

      // Smart screen-space label anti-overlap
      if (state.labels.length > 0) {
        const vw = renderer.domElement.clientWidth || 1;
        const vh = renderer.domElement.clientHeight || 1;
        const ordered = [...state.labels].sort((a, b) => {
          const prio = (item) => {
            if (item.roomId === state.hoveredId || item.roomId === focusedIdRef.current) return 4;
            if (item.isEndpoint) return 3;
            if (item.type === 'exit') return 2;
            if (item.type === 'corridor') return 0;
            return 1;
          };
          return prio(b) - prio(a);
        });

        const placed = [];
        ordered.forEach((item) => {
          proj.copy(item.sprite.getWorldPosition(proj));
          proj.project(camera);
          const sx = (proj.x * 0.5 + 0.5) * vw;
          const sy = (-proj.y * 0.5 + 0.5) * vh;
          const w = Math.min(126, item.boxW * 0.68);
          const h = item.boxH * 0.68;
          const rect = { x1: sx - w / 2, x2: sx + w / 2, y1: sy - h / 2, y2: sy + h / 2 };
          const isHighPrio =
            item.isEndpoint || item.roomId === state.hoveredId || item.roomId === focusedIdRef.current;
          const overlaps =
            !isHighPrio &&
            placed.some((r) => !(rect.x2 < r.x1 || rect.x1 > r.x2 || rect.y2 < r.y1 || rect.y1 > r.y2));
          const targetOpacity = proj.z > 1 ? 0 : overlaps ? 0.14 : 1;
          item.sprite.material.opacity += (targetOpacity - item.sprite.material.opacity) * 0.22;
          if (!overlaps && proj.z <= 1) placed.push(rect);
        });
      }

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
      disposeGroup(siteGroup);
      Object.values(textures).forEach((t) => t?.dispose?.());
      plinthGeo.dispose();
      plateGeo.dispose();
      plateEdges.geometry.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);
  useEffect(() => {
    const state = sceneRefs.current;
    if (!state.roomsGroup || !state.textures) return;

    disposeGroup(state.roomsGroup);
    state.pickables = [];
    state.roomMeshes.clear();
    state.labels = [];
    state.hoveredId = null;

    if (!floorplan || !Array.isArray(floorplan.rooms) || floorplan.rooms.length === 0) return;

    const gw = floorplan.gridWidth || 1000;
    const gh = floorplan.gridHeight || 1000;
    const tex = state.textures;

    floorplan.rooms.forEach((room, idx) => {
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

      const floorTex =
        room.type === 'corridor'
          ? tex.corridorTile
          : room.type === 'restroom'
            ? tex.restroomTile
            : room.type === 'exit'
              ? tex.exitTile
              : tex.roomTile;

      const padMat = new THREE.MeshStandardMaterial({
        map: isStart || isEnd ? null : floorTex,
        color: isStart ? 0x6ee7b7 : isEnd ? 0xfcd34d : style.pad,
        roughness: 0.52,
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
          opacity: isStart || isEnd ? 0.96 : 0.52,
        })
      );
      padOutline.position.copy(padMesh.position);
      roomGroup.add(padOutline);

      const wallHolder = new THREE.Group();
      wallHolder.position.y = padH;
      roomGroup.add(wallHolder);

      const wallH = isStart || isEnd ? Math.max(style.wallH, 5.4) : style.wallH;
      const wt = Math.min(style.wallThick, w * 0.16, d * 0.16);
      const wallColor = isStart ? 0x10b981 : isEnd ? 0xf97316 : style.wall;
      const rawWallOpacity = isStart || isEnd ? 0.65 : style.wallOpacity;

      const wallMat = new THREE.MeshStandardMaterial({
        map: room.type === 'room' || room.type === 'elevator' ? tex.windowTex : null,
        color: wallColor,
        transparent: true,
        opacity: rawWallOpacity,
        roughness: 0.34,
        metalness: 0.18,
        emissive: isStart || isEnd ? wallColor : 0x000000,
        emissiveIntensity: isStart || isEnd ? 0.22 : 0,
      });

      const edgeMat = new THREE.LineBasicMaterial({
        color: isStart ? 0x064e3b : isEnd ? 0x7c2d12 : style.edge,
        transparent: true,
        opacity: 0.78,
      });

      // Raised architectural perimeter walls with clean mullion look
      [
        { gw: w, gd: wt, px: 0, pz: -d / 2 + wt / 2 },
        { gw: w, gd: wt, px: 0, pz: d / 2 - wt / 2 },
        { gw: wt, gd: Math.max(0.4, d - wt * 2), px: -w / 2 + wt / 2, pz: 0 },
        { gw: wt, gd: Math.max(0.4, d - wt * 2), px: w / 2 - wt / 2, pz: 0 },
      ].forEach((spec) => {
        const wGeo = new THREE.BoxGeometry(spec.gw, wallH, spec.gd);
        const wMesh = new THREE.Mesh(wGeo, wallMat);
        wMesh.position.set(spec.px, wallH / 2, spec.pz);
        wMesh.castShadow = room.type !== 'corridor';
        wMesh.receiveShadow = true;
        wMesh.userData = { room };
        wallHolder.add(wMesh);

        const wEdges = new THREE.LineSegments(new THREE.EdgesGeometry(wGeo), edgeMat);
        wEdges.position.copy(wMesh.position);
        wallHolder.add(wEdges);
      });

      // Rich interior furnishings, handrails, exit canopies, elevator cabs, tactile strips!
      populateRoomArchitecture(room, wallHolder, { w, d, wallH, wt }, tex);

      // Hover wireframe outline
      const hoverGeo = new THREE.BoxGeometry(w + 1.1, Math.max(wallH + 1.2, 3.2), d + 1.1);
      const hoverOutline = new THREE.LineSegments(
        new THREE.EdgesGeometry(hoverGeo),
        new THREE.LineBasicMaterial({ color: 0x141b2d, transparent: true, opacity: 0.96 })
      );
      hoverOutline.position.y = padH + Math.max(wallH + 1.2, 3.2) / 2;
      hoverOutline.visible = false;
      roomGroup.add(hoverOutline);

      if (isStart || isEnd) {
        const haloGeo = new THREE.RingGeometry(Math.min(w, d) * 0.3, Math.min(w, d) * 0.42, 36);
        const haloMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf97316,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = padH + 0.22;
        roomGroup.add(halo);
      }

      const staggerY = isStart || isEnd ? 2.6 : (idx % 3) * 1.2;
      const accentHex = isStart ? '#10B981' : isEnd ? '#F97316' : `#${style.wall.toString(16).padStart(6, '0')}`;
      const tag = isStart ? 'START' : isEnd ? 'DEST' : '';
      const shortName = room.name.length > 16 ? `${room.name.slice(0, 14)}…` : room.name;
      const { sprite, boxW, boxH } = createLabelSprite(shortName, tag, accentHex);
      sprite.position.set(0, padH + wallH + 2.8 + staggerY, 0);
      roomGroup.add(sprite);

      state.roomsGroup.add(roomGroup);
      state.labels.push({ sprite, boxW, boxH, roomId: room.id, type: room.type, isEndpoint: isStart || isEnd });
      state.roomMeshes.set(room.id, {
        room,
        padMat,
        wallMat,
        edgeMat,
        wallHolder,
        hoverOutline,
        labelSprite: sprite,
        padH,
        baseWallH: wallH,
        staggerY,
        worldCenter: new THREE.Vector3(cx, 0, cz),
        worldW: w,
        worldD: d,
        baseEmissiveIntensity,
        rawWallOpacity,
        baseWallOpacity: rawWallOpacity,
      });
    });

    applyWallModeVisuals(wallModeRef.current);
  }, [floorplan, startRoomId, endRoomId, applyWallModeVisuals]);

  useEffect(() => {
    const state = sceneRefs.current;
    if (!state.routeGroup) return;

    disposeGroup(state.routeGroup);
    state.routeCurve = null;
    state.walker = null;
    state.walkT = 0;

    if (!floorplan || !Array.isArray(activeRoute) || activeRoute.length < 2) return;

    const gw = floorplan.gridWidth || 1000;
    const gh = floorplan.gridHeight || 1000;
    const pts = activeRoute
      .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
      .map((p) => new THREE.Vector3((p.x - gw / 2) * SCALE, 1.02, (p.y - gh / 2) * SCALE));

    if (pts.length < 2) return;

    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.22);
    state.routeCurve = curve;

    // Sleek floor-hugging glowing route ribbon
    const segments = Math.max(44, pts.length * 16);
    const tubeGeo = new THREE.TubeGeometry(curve, segments, 0.42, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xe5f34a,
      emissive: 0x2563eb,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });
    state.routeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    const glowGeo = new THREE.TubeGeometry(curve, segments, 0.88, 10, false);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    state.routeGroup.add(new THREE.Mesh(glowGeo, glowMat));

    // Destination diamond marker hovering slightly above target
    const endPin = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.4, 0),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85 })
    );
    endPin.position.set(pts[pts.length - 1].x, 4.8, pts[pts.length - 1].z);
    state.routeGroup.add(endPin);

    // Spawn articulated 3D walking PERSON at start of route!
    const walker = createWalkerCharacter();
    walker.position.set(pts[0].x, 0.76, pts[0].z);
    const initTan = curve.getTangentAt(0.01);
    walker.lookAt(pts[0].x + initTan.x * 5, 0.76, pts[0].z + initTan.z * 5);
    state.routeGroup.add(walker);
    state.walker = walker;
  }, [floorplan, activeRoute]);

  const hasRooms = Boolean(floorplan?.rooms?.length);
  const hasRoute = Array.isArray(activeRoute) && activeRoute.length >= 2;
  const focusedRoom = hasRooms ? floorplan.rooms.find((r) => r.id === focusedRoomId) : null;

  return (
    <div ref={viewportRef} className="relative h-full min-h-[420px] w-full select-none overflow-hidden rounded-lg bg-[#EAE4D6] sm:min-h-[540px] lg:min-h-[600px]">
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        role="img"
        aria-label={
          hasRooms
            ? `Interactive 3D architectural model of ${floorplan.name}. Blender-style controls: drag or middle-drag to orbit, right-drag to pan, WASD to fly, Space to walk path.`
            : 'Empty 3D floorplan viewport'
        }
      />

      {!hasRooms && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="border border-[#141B2D] bg-white/95 px-4 py-3 font-mono text-sm text-[#141B2D]">
            No floorplan zones loaded yet.
          </div>
        </div>
      )}

      {/* Top-Left Status & Hover Readout */}
      <div className="pointer-events-none absolute left-3 top-3 flex max-w-[55%] flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 border border-[#141B2D] bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#141B2D] shadow-[2px_2px_0_#141B2D] sm:text-[11px]">
          <span className="tg-pulse-dot h-2 w-2 rounded-full bg-[#2563EB]" />
          <span className="truncate">{floorplan?.category || '3D Explorer'}</span>
        </span>
        {(hoveredRoom || focusedRoom) && (
          <span className="inline-flex items-center gap-1.5 border border-[#141B2D] bg-[#141B2D] px-2.5 py-1 font-mono text-[10px] text-[#E5F34A] sm:text-[11px]">
            {(hoveredRoom || focusedRoom).name} · {(hoveredRoom || focusedRoom).type}
          </span>
        )}
      </div>

      {/* Top-Right Blender Camera Views & Wall Mode */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap justify-end gap-1" role="group" aria-label="3D camera views">
          {[
            { id: 'isometric', label: 'Iso', icon: Layers, keyHint: '0' },
            { id: 'front', label: 'Front', keyHint: '1' },
            { id: 'side', label: 'Side', keyHint: '3' },
            { id: 'topDown', label: 'Top', icon: Compass, keyHint: '7' },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => animateCameraTo(btn.id)}
                aria-pressed={activeView === btn.id}
                title={`View shortcut: ${btn.keyHint}`}
                className={`hud-btn inline-flex cursor-pointer items-center gap-1 border border-[#141B2D] px-2 py-1 font-mono text-[10px] font-bold sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
                  activeView === btn.id
                    ? 'bg-[#141B2D] text-[#E5F34A]'
                    : 'bg-white/95 text-[#141B2D] hover:bg-[#E5F34A]'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                <span>{btn.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => animateCameraTo('reset')}
            aria-label="Reset 3D camera view"
            className="hud-btn inline-flex cursor-pointer items-center gap-1 border border-[#141B2D] bg-white/95 px-2 py-1 font-mono text-[10px] font-bold text-[#141B2D] hover:bg-[#E5F34A] sm:px-2.5 sm:py-1.5 sm:text-[11px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen 3D view'}
            className="hud-btn inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[#141B2D] bg-[#E5F34A] px-2 py-1 font-mono text-[10px] font-bold text-[#141B2D] hover:bg-white sm:px-2.5 sm:py-1.5 sm:text-[11px]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>
        </div>

        <div
          className="inline-flex border border-[#141B2D] bg-white/95 p-0.5 shadow-[2px_2px_0_#141B2D]"
          role="group"
          aria-label="Wall height and X-Ray mode"
        >
          <span className="hidden items-center px-1.5 font-mono text-[9px] font-bold uppercase text-[#475569] sm:inline-flex">
            <Eye className="mr-1 h-3 w-3" /> Walls
          </span>
          {WALL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setWallMode(m.id)}
              aria-pressed={wallMode === m.id}
              className={`cursor-pointer px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                wallMode === m.id ? 'bg-[#2563EB] text-white' : 'text-[#141B2D] hover:bg-[#E5F34A]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Floating Person Walk Player + Blender Nav Hint + Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          {hasRoute && (
            <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 border border-[#141B2D] bg-[#141B2D]/95 px-2.5 py-1.5 text-white shadow-[3px_3px_0_#2563EB]">
              <button
                type="button"
                onClick={toggleWalkRoute}
                className="inline-flex cursor-pointer items-center gap-1.5 bg-[#E5F34A] px-2.5 py-1 font-mono text-[11px] font-bold text-[#141B2D] transition hover:bg-white"
              >
                {isWalking ? (
                  <>
                    <Pause className="h-3 w-3 fill-current" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />
                    {walkProgress >= 99 ? 'Walk Again' : 'Walk Person'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFollowCam((v) => !v);
                  if (!isWalking) restartWalk();
                }}
                aria-pressed={followCam}
                title="3rd-person chase camera behind the walking avatar"
                className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold transition ${
                  followCam
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#070B14]'
                    : 'border-white/25 bg-white/10 text-white hover:border-[#E5F34A]'
                }`}
              >
                <Video className="h-3 w-3" />
                3rd-Person
              </button>

              <div className="flex items-center gap-1.5 px-1">
                <div className="h-1.5 w-14 overflow-hidden bg-white/20 sm:w-20">
                  <div className="h-full bg-[#E5F34A] transition-[width] duration-75" style={{ width: `${walkProgress}%` }} />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-[#E5F34A]">{walkProgress}%</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border border-[#141B2D] bg-white/92 px-2.5 py-1.5 font-mono text-[10px] text-[#141B2D] backdrop-blur-sm">
            {LEGEND_ITEMS.map((item) => (
              <span key={item.key} className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 border border-[#141B2D]/40" style={{ backgroundColor: item.swatch }} />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {/* Subtle Blender-style keyboard hint */}
        <div className="hidden justify-end md:flex">
          <span className="border border-[#141B2D]/30 bg-white/85 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#475569] backdrop-blur-sm">
            Blender nav: Drag/MMB Orbit · Right-drag Pan · Scroll Zoom · WASD/QE Fly · 1/3/7/0 Views · Space Walk
          </span>
        </div>
      </div>
    </div>
  );
}