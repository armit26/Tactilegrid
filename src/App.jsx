import { useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  ArrowUp,
  ArrowUpDown,
  Box,
  CheckCircle2,
  Download,
  Eye,
  Hand,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import LandingFlythrough from './components/LandingFlythrough';
import Floorplan3D from './components/Floorplan3D';
import InteractiveMap2D from './components/InteractiveMap2D';
import { SAMPLE_FLOORPLANS } from './data/sampleFloorplans';
import { auditAccessibility, computeRoute } from './utils/routing';
import { downloadBrailleSvg } from './utils/brailleSvg';

function compressImageToBase64(file, maxSide = 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64 = dataUrl.split(',')[1];
      resolve({ base64, dataUrl, mimeType: 'image/jpeg' });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file. Please upload a PNG or JPG floorplan.'));
    };
    img.src = objectUrl;
  });
}

export default function App() {
  const [floorplans, setFloorplans] = useState(SAMPLE_FLOORPLANS);
  const [selectedMapId, setSelectedMapId] = useState(SAMPLE_FLOORPLANS[0].id);
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'tactile'
  const [startRoomId, setStartRoomId] = useState('r1');
  const [endRoomId, setEndRoomId] = useState('r8');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [selectingTarget, setSelectingTarget] = useState('end');
  const [isParsing, setIsParsing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [roomQuery, setRoomQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState(null);

  const studioRef = useRef(null);

  const floorplan = useMemo(
    () => floorplans.find((m) => m.id === selectedMapId) || floorplans[0],
    [floorplans, selectedMapId]
  );

  const pickDefaultEndpoints = (mapObj) => {
    if (!mapObj?.rooms?.length) return;
    const firstRoom = mapObj.rooms.find((r) => r.type === 'room') || mapObj.rooms[0];
    const firstExit =
      mapObj.rooms.find((r) => r.type === 'exit' && r.id !== firstRoom.id) ||
      mapObj.rooms.find((r) => r.id !== firstRoom.id) ||
      firstRoom;
    setStartRoomId(firstRoom.id);
    setEndRoomId(firstExit.id);
  };

  const handleMapChange = (newId) => {
    setSelectedMapId(newId);
    setRoomQuery('');
    const next = floorplans.find((m) => m.id === newId);
    if (next) pickDefaultEndpoints(next);
  };

  const { points: activeRoute, steps, distanceMeters } = useMemo(
    () => computeRoute(floorplan, startRoomId, endRoomId),
    [floorplan, startRoomId, endRoomId]
  );

  const audit = useMemo(() => auditAccessibility(floorplan), [floorplan]);

  const filteredRooms = useMemo(() => {
    const q = roomQuery.trim().toLowerCase();
    if (!q) return floorplan.rooms;
    return floorplan.rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        String(r.type || '').toLowerCase().includes(q)
    );
  }, [floorplan.rooms, roomQuery]);

  const handleSelectRoom = (room) => {
    if (!room) return;
    if (selectingTarget === 'start') {
      setStartRoomId(room.id);
      setSelectingTarget('end');
    } else {
      setEndRoomId(room.id);
      setSelectingTarget('start');
    }
  };

  const swapEndpoints = () => {
    const prevStart = startRoomId;
    setStartRoomId(endRoomId);
    setEndRoomId(prevStart);
  };

  const speakDirections = () => {
    if (!('speechSynthesis' in window) || !steps.length) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(steps.join(' '));
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  };

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const processUploadedFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusBanner({
        type: 'error',
        text: 'Please select a PNG, JPG, or WebP floorplan image.',
      });
      return;
    }

    setIsParsing(true);
    setStatusBanner({ type: 'info', text: `Analyzing "${file.name}" with Gemini Vision…` });

    try {
      const { base64, dataUrl, mimeType } = await compressImageToBase64(file);
      const res = await fetch('/api/parse-floorplan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, fileName: file.name }),
      });

      const data = await res.json();
      if (!res.ok || !data?.floorplan) {
        throw new Error(data?.error || 'Vision parsing failed. Try a clearer 2D floorplan.');
      }

      const parsedMap = { ...data.floorplan, sourceImageUrl: dataUrl };
      setFloorplans((prev) => [parsedMap, ...prev]);
      setSelectedMapId(parsedMap.id);
      setRoomQuery('');
      pickDefaultEndpoints(parsedMap);
      setStatusBanner({
        type: 'info',
        text: `Mapped "${parsedMap.name}" — ${parsedMap.rooms.length} spaces extracted by Gemini Vision.`,
      });
      scrollToStudio();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err?.message || 'Upload failed.' });
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    await processUploadedFile(file);
  };

  const handleDropUpload = async (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (isParsing) return;
    const file = e.dataTransfer?.files?.[0];
    await processUploadedFile(file);
  };

  const hc = highContrast;
  const cardCls = hc ? 'studio-card-hc rounded-xl p-4' : 'studio-card rounded-xl p-4';
  const labelCls = hc
    ? 'font-mono text-[11px] font-bold uppercase tracking-wider text-[#FACC15]'
    : 'font-mono text-[11px] font-bold uppercase tracking-wider text-[#475569]';
  const selectCls = hc
    ? 'w-full rounded-lg border border-[#38BDF8]/60 bg-[#070B14] px-2.5 py-2 text-xs font-medium text-white'
    : 'w-full rounded-lg border border-[#141B2D]/30 bg-[#F8F6F0] px-2.5 py-2 text-xs font-medium text-[#141B2D]';

  return (
    <div className={hc ? 'hc-scope' : ''}>
      {/* Interactive Scroll-Driven 3D Architectural Landing Flythrough */}
      <LandingFlythrough onEnterStudio={scrollToStudio} />

      {/* Main TactileGrid Studio Workspace */}
      <div
        ref={studioRef}
        id="studio"
        className={`min-h-screen scroll-mt-0 transition-colors duration-300 ${
          hc ? 'drafting-hc text-slate-50' : 'drafting-paper text-[#141B2D]'
        }`}
      >
        {/* Cohesive Sticky Studio Header */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-300 ${
            hc
              ? 'border-[#FACC15]/45 bg-[#070B14]/92 text-white'
              : 'border-[#141B2D] bg-[#F3EFE6]/92 text-[#141B2D]'
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={scrollToTop}
                title="Replay 3D architectural flythrough"
                className={`flex h-9 w-9 cursor-pointer items-center justify-center border transition ${
                  hc
                    ? 'border-[#FACC15] bg-[#0F172A] text-[#FACC15] hover:bg-[#FACC15] hover:text-[#070B14]'
                    : 'border-[#141B2D] bg-[#141B2D] text-[#E5F34A] hover:bg-[#2563EB] hover:text-white'
                }`}
              >
                <Accessibility className="h-5 w-5" />
              </button>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold tracking-tight">TactileGrid</h2>
                  <button
                    type="button"
                    onClick={scrollToTop}
                    className={`hidden cursor-pointer items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider transition sm:inline-flex ${
                      hc
                        ? 'border-[#38BDF8]/40 text-[#38BDF8] hover:border-[#FACC15] hover:text-[#FACC15]'
                        : 'border-[#141B2D]/25 text-[#475569] hover:border-[#141B2D] hover:text-[#141B2D]'
                    }`}
                  >
                    <ArrowUp className="h-2.5 w-2.5" /> Intro
                  </button>
                </div>
                <p
                  className={`font-mono text-[10px] uppercase tracking-wider sm:text-[11px] ${
                    hc ? 'text-[#38BDF8]' : 'text-[#475569]'
                  }`}
                >
                  2D Floorplan → 3D Explorer &amp; Tactile Voice Map
                </p>
              </div>
            </div>

            {/* Dual Mode Switcher */}
            <div
              className={`flex items-center rounded-lg border p-1 ${
                hc ? 'border-[#38BDF8]/50 bg-[#0F172A]' : 'border-[#141B2D] bg-white'
              }`}
              role="group"
              aria-label="Workspace view mode"
            >
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                aria-pressed={viewMode === '3d'}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${
                  viewMode === '3d'
                    ? hc
                      ? 'bg-[#FACC15] text-[#070B14]'
                      : 'bg-[#141B2D] text-[#E5F34A]'
                    : hc
                      ? 'text-slate-200 hover:bg-white/10'
                      : 'text-[#141B2D] hover:bg-[#ECE7DC]'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D Explorer
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tactile')}
                aria-pressed={viewMode === 'tactile'}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${
                  viewMode === 'tactile'
                    ? hc
                      ? 'bg-[#FACC15] text-[#070B14]'
                      : 'bg-[#141B2D] text-[#E5F34A]'
                    : hc
                      ? 'text-slate-200 hover:bg-white/10'
                      : 'text-[#141B2D] hover:bg-[#ECE7DC]'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                Tactile &amp; Voice
              </button>
            </div>

            {/* Primary Actions */}
            <div className="flex items-center gap-2">
              <label
                className={`hud-btn flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                  hc
                    ? 'border-[#38BDF8] bg-[#0F172A] text-white'
                    : 'border-[#141B2D] bg-white text-[#141B2D]'
                } ${isParsing ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}
              >
                {isParsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{isParsing ? 'Parsing…' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isParsing}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => downloadBrailleSvg(floorplan, activeRoute)}
                className={`hud-btn flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                  hc
                    ? 'border-[#FACC15] bg-[#FACC15] text-[#070B14]'
                    : 'border-[#141B2D] bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Braille SVG
              </button>
            </div>
          </div>
        </header>
        {statusBanner && (
          <div className="mx-auto max-w-7xl px-4 pt-3">
            <div
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                statusBanner.type === 'error'
                  ? hc
                    ? 'border-red-400 bg-red-950/90 text-red-100'
                    : 'border-red-400 bg-red-50 text-red-900'
                  : hc
                    ? 'border-[#38BDF8] bg-[#0F172A] text-[#E0F2FE]'
                    : 'border-[#2563EB] bg-blue-50 text-blue-950'
              }`}
              role="status"
            >
              <span className="flex items-center gap-2">
                {statusBanner.type === 'error' ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                ) : isParsing ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                )}
                {statusBanner.text}
              </span>
              {!isParsing && (
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  className="ml-3 shrink-0 cursor-pointer font-mono font-bold underline"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Studio Workspace */}
        <main className="mx-auto grid max-w-7xl grid-cols-1 gap-4 p-4 pb-12 lg:grid-cols-12">
          {/* Left Control Rail */}
          <aside className="space-y-4 lg:col-span-4">
            {/* Blueprint & Route Card */}
            <section className={cardCls}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className={labelCls}>Blueprint &amp; Route</span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    hc
                      ? 'border-[#38BDF8]/40 bg-[#070B14] text-[#38BDF8]'
                      : 'border-[#141B2D]/20 bg-[#ECE7DC] text-[#141B2D]'
                  }`}
                >
                  {floorplan.sourceImageUrl ? 'Gemini Vision JSON' : 'Fictional Sample'}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Floorplan</label>
                  <select
                    value={selectedMapId}
                    onChange={(e) => handleMapChange(e.target.value)}
                    className={selectCls}
                  >
                    {floorplans.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                  <div>
                    <label
                      className={`mb-1 flex items-center gap-1 text-xs font-semibold ${
                        hc ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    >
                      <MapPin className="h-3 w-3" /> Start
                    </label>
                    <select
                      value={startRoomId}
                      onChange={(e) => setStartRoomId(e.target.value)}
                      className={selectCls}
                    >
                      {floorplan.rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={swapEndpoints}
                    title="Swap start and destination"
                    aria-label="Swap start and destination"
                    className={`mb-0.5 flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-lg border transition ${
                      hc
                        ? 'border-[#FACC15]/60 bg-[#070B14] text-[#FACC15] hover:bg-[#FACC15] hover:text-[#070B14]'
                        : 'border-[#141B2D]/30 bg-[#F8F6F0] text-[#141B2D] hover:bg-[#E5F34A]'
                    }`}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>

                  <div>
                    <label
                      className={`mb-1 flex items-center gap-1 text-xs font-semibold ${
                        hc ? 'text-amber-300' : 'text-orange-700'
                      }`}
                    >
                      <Navigation className="h-3 w-3" /> Dest
                    </label>
                    <select
                      value={endRoomId}
                      onChange={(e) => setEndRoomId(e.target.value)}
                      className={selectCls}
                    >
                      {floorplan.rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setVoiceEnabled((v) => !v)}
                    aria-pressed={voiceEnabled}
                    className={`hud-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                      voiceEnabled
                        ? hc
                          ? 'border-[#38BDF8] bg-[#38BDF8] text-[#070B14]'
                          : 'border-[#141B2D] bg-[#141B2D] text-white'
                        : hc
                          ? 'border-white/25 bg-[#070B14] text-slate-300'
                          : 'border-[#141B2D]/30 bg-white text-[#475569]'
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    {voiceEnabled ? 'Voice On' : 'Muted'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHighContrast((c) => !c)}
                    aria-pressed={highContrast}
                    className={`hud-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                      highContrast
                        ? 'border-[#FACC15] bg-[#FACC15] text-[#070B14]'
                        : 'border-[#141B2D]/30 bg-white text-[#141B2D]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {highContrast ? 'High Contrast' : 'Paper Mode'}
                  </button>
                </div>
              </div>
            </section>

            {/* Drag-and-Drop Floorplan Upload Card */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleDropUpload}
              className={`rounded-xl border-2 border-dashed p-3.5 text-center transition ${
                isDraggingFile
                  ? hc
                    ? 'border-[#FACC15] bg-[#FACC15]/15'
                    : 'border-[#2563EB] bg-blue-50'
                  : hc
                    ? 'border-[#38BDF8]/45 bg-[#0F172A]/90'
                    : 'border-[#141B2D]/30 bg-white/80 hover:border-[#2563EB]'
              }`}
            >
              <label className={`flex flex-col items-center gap-1.5 ${isParsing ? 'cursor-wait' : 'cursor-pointer'}`}>
                {isParsing ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
                ) : (
                  <Upload className={`h-5 w-5 ${hc ? 'text-[#FACC15]' : 'text-[#2563EB]'}`} />
                )}
                <span className="font-display text-xs font-bold">
                  {isParsing
                    ? 'Extracting walls with Gemini Vision…'
                    : 'Drop a 2D floorplan image or click to upload'}
                </span>
                <span className={`font-mono text-[10px] ${hc ? 'text-slate-400' : 'text-[#475569]'}`}>
                  PNG · JPG · WebP → live 3D &amp; tactile map
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isParsing}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </section>

            {/* Quick Room Search & Filter */}
            <section className={cardCls}>
              <div className="mb-2 flex items-center justify-between">
                <span className={labelCls}>Quick Room Finder</span>
                <span className={`font-mono text-[10px] ${hc ? 'text-slate-400' : 'text-[#475569]'}`}>
                  {filteredRooms.length}/{floorplan.rooms.length}
                </span>
              </div>
              <div className="relative mb-2">
                <Search
                  className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                    hc ? 'text-[#38BDF8]' : 'text-[#475569]'
                  }`}
                />
                <input
                  type="text"
                  value={roomQuery}
                  onChange={(e) => setRoomQuery(e.target.value)}
                  placeholder="Filter by name or type…"
                  aria-label="Filter rooms by name or type"
                  className={`w-full rounded-lg border py-1.5 pl-8 pr-7 font-mono text-xs outline-none ${
                    hc
                      ? 'border-[#38BDF8]/50 bg-[#070B14] text-white placeholder:text-slate-500'
                      : 'border-[#141B2D]/25 bg-[#F8F6F0] text-[#141B2D] placeholder:text-[#64748B]'
                  }`}
                />
                {roomQuery && (
                  <button
                    type="button"
                    onClick={() => setRoomQuery('')}
                    aria-label="Clear room filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer opacity-70 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="studio-scroll flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {filteredRooms.length === 0 ? (
                  <p className={`py-2 font-mono text-[11px] ${hc ? 'text-slate-400' : 'text-[#475569]'}`}>
                    No zones match &ldquo;{roomQuery}&rdquo;.
                  </p>
                ) : (
                  filteredRooms.map((r) => {
                    const isStart = r.id === startRoomId;
                    const isEnd = r.id === endRoomId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleSelectRoom(r)}
                        className={`cursor-pointer rounded border px-2 py-1 font-mono text-[10px] font-semibold transition ${
                          isStart
                            ? 'border-emerald-500 bg-emerald-500 text-[#070B14]'
                            : isEnd
                              ? 'border-amber-500 bg-amber-400 text-[#070B14]'
                              : hc
                                ? 'border-[#38BDF8]/35 bg-[#070B14] text-slate-200 hover:border-[#FACC15]'
                                : 'border-[#141B2D]/20 bg-[#F8F6F0] text-[#141B2D] hover:bg-[#E5F34A]'
                        }`}
                      >
                        {r.name}
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Original Upload Reference */}
            {floorplan.sourceImageUrl && (
              <section className={cardCls}>
                <div className={`mb-2 flex items-center gap-1.5 ${labelCls}`}>
                  <ImageIcon className="h-3.5 w-3.5" />
                  Original 2D Source
                </div>
                <img
                  src={floorplan.sourceImageUrl}
                  alt="Uploaded 2D floorplan"
                  className="max-h-36 w-full rounded-lg border border-black/15 bg-white object-contain"
                />
              </section>
            )}

            {/* Landmark Voice Directions */}
            <section className={cardCls}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className={labelCls}>Landmark Directions ({distanceMeters}m)</span>
                <button
                  type="button"
                  onClick={speakDirections}
                  disabled={!steps.length}
                  className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-bold transition disabled:opacity-40 ${
                    hc
                      ? 'border-[#FACC15] bg-[#FACC15] text-[#070B14]'
                      : 'border-[#141B2D]/20 bg-[#ECE7DC] text-[#141B2D] hover:bg-[#E5F34A]'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" /> Read Aloud
                </button>
              </div>
              {steps.length ? (
                <ol className={`space-y-1.5 text-xs ${hc ? 'text-slate-200' : 'text-[#1E293B]'}`}>
                  {steps.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span
                        className={`font-mono font-bold ${hc ? 'text-[#FACC15]' : 'text-[#2563EB]'}`}
                      >
                        {i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={`text-xs ${hc ? 'text-slate-400' : 'text-[#475569]'}`}>
                  Pick two different spaces to calculate a route.
                </p>
              )}
            </section>

            {/* Accessibility Readiness Card */}
            <section className={cardCls}>
              <div className="mb-2 flex items-center justify-between">
                <span className={labelCls}>Accessibility Audit</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                    audit.score >= 75
                      ? 'bg-emerald-100 text-emerald-800'
                      : audit.score >= 50
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {audit.score}% Ready
                </span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {audit.checks.map((c) => (
                  <li
                    key={c.label}
                    className={`flex items-center justify-between ${
                      hc ? 'text-slate-200' : 'text-[#1E293B]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${
                          c.pass ? 'text-emerald-500' : hc ? 'text-slate-600' : 'text-neutral-300'
                        }`}
                      />
                      {c.label}
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        hc ? 'text-[#38BDF8]' : 'text-[#475569]'
                      }`}
                    >
                      {c.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>

          {/* Right Main Interactive Viewport */}
          <section className="lg:col-span-8">
            <div
              className={`h-full min-h-[480px] rounded-xl border-2 p-2 sm:min-h-[560px] sm:p-3 ${
                hc
                  ? 'border-[#FACC15] bg-[#0F172A] shadow-[4px_4px_0_rgba(56,189,248,0.3)]'
                  : 'border-[#141B2D] bg-white shadow-[5px_5px_0_#141B2D]'
              }`}
            >
              {viewMode === '3d' ? (
                <Floorplan3D
                  floorplan={floorplan}
                  startRoomId={startRoomId}
                  endRoomId={endRoomId}
                  activeRoute={activeRoute}
                  onSelectRoom={handleSelectRoom}
                />
              ) : (
                <InteractiveMap2D
                  floorplan={floorplan}
                  startRoomId={startRoomId}
                  endRoomId={endRoomId}
                  activeRoute={activeRoute}
                  voiceEnabled={voiceEnabled}
                  highContrast={highContrast}
                  onSelectRoom={handleSelectRoom}
                />
              )}
            </div>
          </section>
        </main>

        {/* Minimal Studio Footer */}
        <footer
          className={`border-t px-4 py-4 font-mono text-[11px] ${
            hc
              ? 'border-[#38BDF8]/30 bg-[#070B14] text-slate-400'
              : 'border-[#141B2D]/20 bg-[#ECE7DC]/70 text-[#475569]'
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong className={hc ? 'text-[#FACC15]' : 'text-[#141B2D]'}>TactileGrid</strong> ·
              Team Santa Claude
            </span>
            <span>Interactive 3D Explorer · Tactile &amp; Voice · Embossable Grade-1 Braille SVG</span>
          </div>
        </footer>
      </div>
    </div>
  );
}