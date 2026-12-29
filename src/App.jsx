import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Box,
  CheckCircle2,
  Download,
  Ear,
  Eye,
  FileJson,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';

import {
  SAMPLE_FLOORPLANS,
  ROOM_TYPE_META,
  computeRoute,
} from './data/sampleFloorplans';
import Floorplan3D from './components/Floorplan3D';
import TactileVoiceCanvas from './components/TactileVoiceCanvas';
import InspectorPanel from './components/InspectorPanel';
import WorkflowSection from './components/WorkflowSection';
import { downloadBrailleSvg } from './utils/brailleSvgExport';
import { parseFloorplanImage } from './utils/visionParser';

import ToggleSquash from './components/interactions/ToggleSquash';
import HoldToDelete from './components/interactions/HoldToDelete';
import GlidingTab from './components/interactions/GlidingTab';
import MenuFromButton from './components/interactions/MenuFromButton';
import SkeletonHandoff from './components/interactions/SkeletonHandoff';
import ButtonToProgress from './components/interactions/ButtonToProgress';
import SearchUnroll from './components/interactions/SearchUnroll';
import DragTilt from './components/interactions/DragTilt';

const STORAGE_KEY = 'tactilegrid_favorites_v1';

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function BlueprintMiniSvg({ floorplan, active, dark }) {
  const gw = floorplan.gridWidth || 1000;
  const gh = floorplan.gridHeight || 1000;
  return (
    <svg
      viewBox={`0 0 ${gw} ${gh}`}
      className={`w-full h-24 border ${
        dark
          ? 'bg-[#070B14] border-[#38BDF8]/50'
          : active
            ? 'bg-[#EFEAE0] border-[#141B2D]'
            : 'bg-[#F8F6F0] border-[#141B2D]/30'
      }`}
      aria-hidden="true"
    >
      {floorplan.rooms.map((room) => {
        const meta = ROOM_TYPE_META[room.type] || ROOM_TYPE_META.room;
        return (
          <rect
            key={room.id}
            x={room.x}
            y={room.y}
            width={room.width}
            height={room.height}
            fill={dark ? meta.tactileFill : meta.padColor}
            stroke={dark ? meta.tactileStroke : meta.color}
            strokeWidth={room.type === 'corridor' ? 12 : 20}
            strokeDasharray={room.type === 'corridor' ? '26 16' : undefined}
          />
        );
      })}
    </svg>
  );
}

export default function App() {
  const [floorplans, setFloorplans] = useState(SAMPLE_FLOORPLANS);
  const [activePlanId, setActivePlanId] = useState(SAMPLE_FLOORPLANS[0].id);
  const [tactileMode, setTactileMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [panelTab, setPanelTab] = useState('explore');

  const [startRoomId, setStartRoomId] = useState(SAMPLE_FLOORPLANS[0].defaultStartId);
  const [endRoomId, setEndRoomId] = useState(SAMPLE_FLOORPLANS[0].defaultEndId);
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  const [isSwitching, setIsSwitching] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parserNotice, setParserNotice] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [favorites, setFavorites] = useState(loadFavorites);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const workspaceRef = useRef(null);
  const heroRef = useRef(null);
  const toastTimerRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroCardY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const heroCardRotate = useTransform(scrollYProgress, [0, 1], [0, -2.5]);

  const activePlan = useMemo(
    () => floorplans.find((p) => p.id === activePlanId) || floorplans[0],
    [floorplans, activePlanId]
  );

  const { routePoints, instructions, distanceMeters, roomPath } = useMemo(
    () => computeRoute(activePlan, startRoomId, endRoomId),
    [activePlan, startRoomId, endRoomId]
  );

  const selectedRoom = useMemo(
    () => activePlan?.rooms?.find((r) => r.id === selectedRoomId) || null,
    [activePlan, selectedRoomId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage quota errors
    }
  }, [favorites]);

  const showToast = useCallback((message, undoFn = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, undo: undoFn });
    toastTimerRef.current = setTimeout(() => setToast(null), 4600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const switchBlueprint = useCallback(
    (planId, list = floorplans) => {
      if (planId === activePlanId) return;
      const target = list.find((p) => p.id === planId);
      if (!target) return;
      setIsSwitching(true);
      setActivePlanId(planId);
      setStartRoomId(target.defaultStartId || target.rooms[0]?.id || '');
      setEndRoomId(
        target.defaultEndId || target.rooms[Math.max(0, target.rooms.length - 1)]?.id || ''
      );
      setSelectedRoomId(null);
      setTimeout(() => setIsSwitching(false), 300);
    },
    [floorplans, activePlanId]
  );

  const handleRoomSelect = useCallback(
    (room) => {
      if (!room) return;
      setSelectedRoomId(room.id);
      if (room.id !== startRoomId && panelTab === 'route') setEndRoomId(room.id);
      showToast(`Selected: ${room.name} (${ROOM_TYPE_META[room.type]?.label || 'Zone'})`);
    },
    [startRoomId, panelTab, showToast]
  );

  const handleSearchPick = useCallback(
    (room) => {
      if (!room) return;
      setSelectedRoomId(room.id);
      if (room.id !== startRoomId) setEndRoomId(room.id);
      setPanelTab('explore');
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`Highlighted ${room.name} & updated destination.`);
    },
    [startRoomId, showToast]
  );

  const toggleFavorite = useCallback((roomId) => {
    setFavorites((prev) => {
      const next = { ...prev };
      if (next[roomId]) delete next[roomId];
      else next[roomId] = true;
      return next;
    });
  }, []);

  const favoriteCount = useMemo(
    () => activePlan?.rooms?.filter((r) => Boolean(favorites[r.id])).length || 0,
    [activePlan, favorites]
  );

  const handleExportSvg = useCallback(async () => {
    const ok = downloadBrailleSvg(activePlan, routePoints, startRoomId, endRoomId);
    if (ok) showToast(`Exported raised-line Braille SVG for ${activePlan.shortLabel}.`);
  }, [activePlan, routePoints, startRoomId, endRoomId, showToast]);

  const handleProcessFile = useCallback(
    async (file) => {
      if (!file) return;
      setIsParsing(true);
      setParserNotice(null);
      try {
        const result = await parseFloorplanImage(file);
        const newPlan = result.floorplan;
        setFloorplans((prev) => [...prev, newPlan]);
        setActivePlanId(newPlan.id);
        setStartRoomId(newPlan.defaultStartId);
        setEndRoomId(newPlan.defaultEndId);
        setSelectedRoomId(null);
        setParserNotice({ mode: result.mode, text: result.notice });
        showToast(`Loaded "${newPlan.name}" (${newPlan.rooms.length} zones).`);
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        setParserNotice({ mode: 'error', text: err.message || 'Could not parse image.' });
        showToast(err.message || 'Upload failed.');
      } finally {
        setIsParsing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [showToast]
  );

  const handleRefreshWorkspace = useCallback(async () => {
    setIsSwitching(true);
    await new Promise((r) => setTimeout(r, 340));
    setSelectedRoomId(null);
    setStartRoomId(activePlan.defaultStartId || activePlan.rooms[0]?.id || '');
    setEndRoomId(activePlan.defaultEndId || activePlan.rooms[activePlan.rooms.length - 1]?.id || '');
    setIsSwitching(false);
    showToast('Blueprint view & default route refreshed.');
  }, [activePlan, showToast]);

  const handleClearRoute = useCallback(() => {
    const prevStart = startRoomId;
    const prevEnd = endRoomId;
    setStartRoomId('');
    setEndRoomId('');
    showToast('Route cleared.', () => {
      setStartRoomId(prevStart);
      setEndRoomId(prevEnd);
    });
  }, [startRoomId, endRoomId, showToast]);

  const handleClearFavorites = useCallback(() => {
    const snapshot = { ...favorites };
    setFavorites({});
    showToast('Pinned rooms cleared.', () => setFavorites(snapshot));
  }, [favorites, showToast]);

  const handleDeleteCustomMap = useCallback(() => {
    if (!activePlan?.isCustom) return;
    const removed = activePlan;
    const prevList = floorplans;
    const nextList = floorplans.filter((p) => p.id !== removed.id);
    setFloorplans(nextList);
    const fallback = nextList[0];
    setActivePlanId(fallback.id);
    setStartRoomId(fallback.defaultStartId);
    setEndRoomId(fallback.defaultEndId);
    setSelectedRoomId(null);
    showToast(`Deleted "${removed.shortLabel}".`, () => {
      setFloorplans(prevList);
      setActivePlanId(removed.id);
      setStartRoomId(removed.defaultStartId);
      setEndRoomId(removed.defaultEndId);
    });
  }, [activePlan, floorplans, showToast]);

  const handleSpeakInstructions = useCallback(() => {
    if (!soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast(soundEnabled ? 'Speech synthesis unavailable on this browser.' : 'Audio is muted.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(instructions.join(' '));
      utt.rate = 1.03;
      window.speechSynthesis.speak(utt);
      showToast(`Speaking ${instructions.length} landmark steps…`);
    } catch {
      showToast('Could not start speech output.');
    }
  }, [soundEnabled, instructions, showToast]);

  const blueprintTabs = useMemo(
    () =>
      floorplans.map((p) => ({
        id: p.id,
        label: p.shortLabel || p.name.slice(0, 14),
        count: p.rooms.length,
      })),
    [floorplans]
  );

  const fabActions = useMemo(
    () => [
      { id: 'upload', label: 'Upload 2D Map', icon: Upload, onClick: () => fileInputRef.current?.click() },
      { id: 'export', label: 'Export Braille SVG', icon: Download, onClick: handleExportSvg },
      {
        id: 'mode',
        label: tactileMode ? 'Switch to 3D Explorer' : 'Switch to Tactile Mode',
        icon: tactileMode ? Eye : Ear,
        onClick: () => setTactileMode((v) => !v),
      },
      { id: 'reset', label: 'Reset Route & View', icon: RotateCcw, onClick: handleRefreshWorkspace },
    ],
    [tactileMode, handleExportSvg, handleRefreshWorkspace]
  );

  const dark = tactileMode;

  return (
    <div
      data-mode={dark ? 'tactile' : '3d'}
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        dark ? 'bg-[#070B14] text-white tactile-scope' : 'drafting-bg text-[#141B2D]'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label="Upload 2D floorplan image"
        onChange={(e) => handleProcessFile(e.target.files?.[0])}
      />

      {/* COMPACT STICKY HEADER */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          dark ? 'bg-[#070B14]/92 border-[#38BDF8]/50' : 'bg-[#F5F2EB]/92 border-[#141B2D]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5 min-w-0 shrink-0" aria-label="TactileGrid Home">
            <span
              className={`w-8 h-8 border grid grid-cols-2 grid-rows-2 p-1 gap-0.5 shrink-0 ${
                dark ? 'bg-[#0F172A] border-[#E5F34A]' : 'bg-[#141B2D] border-[#141B2D]'
              }`}
            >
              <span className="bg-[#E5F34A] block" />
              <span className="bg-[#38BDF8] block" />
              <span className="bg-white/80 block" />
              <span className="bg-[#10B981] block" />
            </span>
            <div className="leading-none">
              <div className="font-display font-bold text-base sm:text-lg tracking-tight">TactileGrid</div>
              <div
                className={`text-[9px] font-mono uppercase tracking-widest hidden sm:block ${
                  dark ? 'text-[#38BDF8]' : 'text-[#475569]'
                }`}
              >
                Team Santa Claude
              </div>
            </div>
          </a>

          <div className="hidden md:flex items-center">
            <ToggleSquash
              checked={tactileMode}
              onChange={setTactileMode}
              labelLeft="3D Explorer"
              labelRight="Tactile & Voice"
              ariaLabel="Switch between 3D Explorer and Tactile & Voice Accessible Mode"
              darkTrack={dark}
            />
          </div>

          <div className="flex items-center gap-2">
            <SearchUnroll rooms={activePlan?.rooms || []} onSelectRoom={handleSearchPick} dark={dark} />
            <ButtonToProgress
              idleLabel="Braille SVG"
              workingLabel="Encoding"
              doneLabel="Downloaded!"
              icon={Download}
              onAction={handleExportSvg}
              variant={dark ? 'lime' : 'primary'}
              className="hidden sm:inline-flex !py-1.5 !px-3"
              duration={680}
            />
          </div>
        </div>

        <div
          className={`md:hidden border-t px-3 py-1.5 flex items-center justify-between gap-2 ${
            dark ? 'border-[#38BDF8]/30 bg-[#0F172A]/80' : 'border-[#141B2D]/15 bg-white/60'
          }`}
        >
          <ToggleSquash
            checked={tactileMode}
            onChange={setTactileMode}
            labelLeft="3D"
            labelRight="Tactile"
            ariaLabel="Switch between 3D Explorer and Tactile & Voice Mode"
            compact
            darkTrack={dark}
          />
          <button
            type="button"
            onClick={handleExportSvg}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
              dark
                ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                : 'bg-[#2563EB] text-white border-[#141B2D]'
            }`}
          >
            <Download className="w-3 h-3" /> SVG
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* SCROLL-LINKED ARCHITECTURAL HERO */}
        <section ref={heroRef} className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-8 lg:pt-12 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div
                className={`inline-flex items-center gap-2 px-2.5 py-1 border text-[11px] font-mono font-semibold uppercase tracking-wider mb-4 ${
                  dark
                    ? 'bg-[#0F172A] border-[#38BDF8] text-[#E5F34A]'
                    : 'bg-[#E5F34A] border-[#141B2D] text-[#141B2D]'
                }`}
              >
                <span>Rev 1.0 · Normalized 0..1000 Blueprint</span>
              </div>

              <h1 className="font-display font-bold text-3xl sm:text-5xl lg:text-[54px] tracking-tight leading-[1.03]">
                Any flat 2D floorplan, rebuilt into{' '}
                <span className={dark ? 'text-[#E5F34A]' : 'text-[#2563EB]'}>3D &amp; touch-voice</span>{' '}
                navigation.
              </h1>

              <p
                className={`mt-4 text-sm sm:text-base max-w-2xl leading-relaxed ${
                  dark ? 'text-[#CBD5E1]' : 'text-[#475569]'
                }`}
              >
                Upload a building blueprint or pick a sample campus, metro, or hospital wing. One shared JSON
                map drives an interactive Three.js 3D navigator, a high-contrast audio-haptic tactile surface,
                and an embossable Grade-1 Braille SVG export.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className={`arch-btn inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-mono font-bold cursor-pointer ${
                    dark
                      ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                      : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D]'
                  }`}
                >
                  Open Live Studio
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`arch-btn inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-mono font-bold cursor-pointer ${
                    dark
                      ? 'bg-[#0F172A] text-white border-[#38BDF8]'
                      : 'bg-white text-[#141B2D] border-[#141B2D]'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  Upload 2D Map
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <motion.div
                style={{ y: heroCardY, rotate: heroCardRotate }}
                className={`border p-4 sm:p-5 ${dark ? 'tactile-shell' : 'arch-card-elevated'}`}
              >
                <div
                  className={`flex items-center justify-between text-[10px] font-mono uppercase tracking-widest pb-3 mb-3 border-b ${
                    dark ? 'border-[#38BDF8]/40 text-[#38BDF8]' : 'border-[#141B2D]/20 text-[#475569]'
                  }`}
                >
                  <span>Shared Architecture Spec</span>
                  <span>2 Modes · 1 Map</span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div
                    className={`p-2.5 border ${
                      dark ? 'bg-[#070B14] border-[#38BDF8]/40' : 'bg-[#F8F6F0] border-[#141B2D]/25'
                    }`}
                  >
                    <Box className={`w-4 h-4 mb-1.5 ${dark ? 'text-[#38BDF8]' : 'text-[#2563EB]'}`} />
                    <div className="font-mono text-[11px] font-bold">3D View</div>
                    <div className="text-[10px] opacity-70">Three.js</div>
                  </div>
                  <div
                    className={`p-2.5 border ${
                      dark ? 'bg-[#070B14] border-[#E5F34A]/60' : 'bg-[#F8F6F0] border-[#141B2D]/25'
                    }`}
                  >
                    <Ear className={`w-4 h-4 mb-1.5 ${dark ? 'text-[#E5F34A]' : 'text-[#10B981]'}`} />
                    <div className="font-mono text-[11px] font-bold">Tactile</div>
                    <div className="text-[10px] opacity-70">Voice + Buzz</div>
                  </div>
                  <div
                    className={`p-2.5 border ${
                      dark ? 'bg-[#070B14] border-[#38BDF8]/40' : 'bg-[#F8F6F0] border-[#141B2D]/25'
                    }`}
                  >
                    <FileJson className={`w-4 h-4 mb-1.5 ${dark ? 'text-[#FBBF24]' : 'text-[#F59E0B]'}`} />
                    <div className="font-mono text-[11px] font-bold">Braille</div>
                    <div className="text-[10px] opacity-70">SVG Export</div>
                  </div>
                </div>

                <div
                  className={`p-3 border font-mono text-[11px] leading-relaxed ${
                    dark
                      ? 'bg-[#070B14] border-[#38BDF8]/30 text-[#CBD5E1]'
                      : 'bg-[#141B2D] border-[#141B2D] text-[#E2E8F0]'
                  }`}
                >
                  <div className="text-[#E5F34A] mb-1">{`// active blueprint: ${activePlan.id}`}</div>
                  <div>
                    zones: <span className="text-[#38BDF8]">{activePlan.rooms.length}</span> · route points:{' '}
                    <span className="text-[#34D399]">{routePoints.length}</span> · distance:{' '}
                    <span className="text-[#FBBF24]">~{distanceMeters}m</span>
                  </div>
                  <div className="opacity-70 mt-1">
                    coords: (0..{activePlan.gridWidth}, 0..{activePlan.gridHeight})
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE EXPLORER WORKSPACE */}
        <section ref={workspaceRef} id="workspace" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 scroll-mt-20">
          <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                className={`text-[10px] font-mono font-bold uppercase tracking-widest mb-1.5 ${
                  dark ? 'text-[#38BDF8]' : 'text-[#475569]'
                }`}
              >
                01 / Select Blueprint or Upload Your Own
              </div>
              <GlidingTab
                tabs={blueprintTabs}
                activeId={activePlanId}
                onChange={(id) => switchBlueprint(id)}
                layoutId="blueprint-switcher-pill"
                ariaLabel="Floorplan blueprints"
                dark={dark}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ButtonToProgress
                idleLabel="Upload 2D Map"
                workingLabel="Parsing…"
                doneLabel="Blueprint Ready!"
                icon={Upload}
                onAction={() => fileInputRef.current?.click()}
                variant="dark"
                duration={420}
              />
              {activePlan?.isCustom && (
                <HoldToDelete label="Delete Map" onConfirm={handleDeleteCustomMap} compact />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
            {floorplans.slice(0, 3).map((plan) => {
              const isActive = plan.id === activePlanId;
              return (
                <DragTilt
                  key={plan.id}
                  active={isActive}
                  onClick={() => switchBlueprint(plan.id)}
                  ariaLabel={`Load ${plan.name}`}
                  className={`p-3 border cursor-pointer transition-colors ${
                    dark
                      ? isActive
                        ? 'bg-[#0F172A] border-[#E5F34A] shadow-[4px_4px_0_#38BDF8]'
                        : 'bg-[#0F172A]/70 border-[#38BDF8]/40 hover:border-[#E5F34A]'
                      : isActive
                        ? 'bg-white border-[#141B2D] shadow-[4px_4px_0_#141B2D]'
                        : 'bg-white/80 border-[#141B2D]/40 hover:border-[#141B2D]'
                  }`}
                >
                  <BlueprintMiniSvg floorplan={plan} active={isActive} dark={dark} />
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm truncate">{plan.shortLabel}</div>
                      <div className={`text-[10px] font-mono truncate ${dark ? 'text-[#94A3B8]' : 'text-[#475569]'}`}>
                        {plan.subtitle}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${
                        isActive
                          ? dark
                            ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                            : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D]'
                          : 'border-current/25 opacity-70'
                      }`}
                    >
                      {isActive ? 'ACTIVE' : 'LOAD'}
                    </span>
                  </div>
                </DragTilt>
              );
            })}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              const file = e.dataTransfer?.files?.[0];
              if (file) handleProcessFile(file);
            }}
            className={`mb-5 px-3.5 py-2.5 border border-dashed flex flex-wrap items-center justify-between gap-2 transition-colors ${
              isDragOver
                ? dark
                  ? 'border-[#E5F34A] bg-[#E5F34A]/15'
                  : 'border-[#2563EB] bg-[#DBEAFE]/70'
                : dark
                  ? 'border-[#38BDF8]/45 bg-[#0F172A]/60'
                  : 'border-[#141B2D]/40 bg-white/60'
            }`}
          >
            <div className="flex items-center gap-2 text-xs min-w-0">
              <Sparkles className={`w-4 h-4 shrink-0 ${dark ? 'text-[#E5F34A]' : 'text-[#2563EB]'}`} />
              <span className="font-medium truncate">
                Drop a 2D floorplan image (PNG / JPG / WEBP) to parse into the shared JSON contract.
              </span>
            </div>
            {parserNotice ? (
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 border ${
                  parserNotice.mode === 'live'
                    ? 'bg-[#D1FAE5] text-[#065F46] border-[#10B981]'
                    : parserNotice.mode === 'error'
                      ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]'
                      : 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                }`}
              >
                {parserNotice.mode === 'live' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{parserNotice.text}</span>
              </span>
            ) : (
              <span className="text-[10px] font-mono opacity-65">
                Auto-switches between Gemini Vision API &amp; Demo local parser
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className={`lg:col-span-8 border p-1.5 ${dark ? 'tactile-shell' : 'arch-card-elevated'}`}>
              <SkeletonHandoff
                loading={isSwitching || isParsing}
                variant="canvas"
                dark={dark}
                label={isParsing ? 'Vision AI parsing floorplan…' : `Loading ${activePlan.shortLabel}…`}
              >
                {tactileMode ? (
                  <TactileVoiceCanvas
                    floorplan={activePlan}
                    startRoomId={startRoomId}
                    endRoomId={endRoomId}
                    activeRoute={routePoints}
                    instructions={instructions}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled((v) => !v)}
                    onSelectRoom={handleRoomSelect}
                  />
                ) : (
                  <Floorplan3D
                    floorplan={activePlan}
                    startRoomId={startRoomId}
                    endRoomId={endRoomId}
                    activeRoute={routePoints}
                    onSelectRoom={handleRoomSelect}
                  />
                )}
              </SkeletonHandoff>
            </div>

            <InspectorPanel
              activePlan={activePlan}
              panelTab={panelTab}
              setPanelTab={setPanelTab}
              dark={dark}
              isSwitching={isSwitching}
              selectedRoom={selectedRoom}
              startRoomId={startRoomId}
              endRoomId={endRoomId}
              setStartRoomId={setStartRoomId}
              setEndRoomId={setEndRoomId}
              distanceMeters={distanceMeters}
              roomPath={roomPath}
              instructions={instructions}
              favorites={favorites}
              favoriteCount={favoriteCount}
              soundEnabled={soundEnabled}
              setSoundEnabled={setSoundEnabled}
              onSelectRoom={handleRoomSelect}
              onToggleFavorite={toggleFavorite}
              onRefreshWorkspace={handleRefreshWorkspace}
              onClearRoute={handleClearRoute}
              onClearFavorites={handleClearFavorites}
              onSpeakInstructions={handleSpeakInstructions}
              onExportSvg={handleExportSvg}
            />
          </div>
        </section>

        <WorkflowSection dark={dark} />
      </main>

      <MenuFromButton actions={fabActions} label="Quick Actions" dark={dark} />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-5 z-50 max-w-xs sm:max-w-sm flex items-center gap-3 px-3.5 py-2.5 bg-[#141B2D] text-white border border-[#E5F34A] shadow-[4px_4px_0_#2563EB] text-xs font-mono"
          >
            <span className="truncate">{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo();
                  setToast(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E5F34A] text-[#141B2D] font-bold cursor-pointer shrink-0"
              >
                <Undo2 className="w-3 h-3" /> Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}