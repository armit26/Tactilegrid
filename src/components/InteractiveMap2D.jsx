import { useEffect, useRef, useState } from 'react';
import { Box, Layers, Maximize2, Minimize2, Move3d, Sparkles } from 'lucide-react';
import TactileCanvas from './TactileCanvas';

/**
 * Wraps the untouched <TactileCanvas /> with interactive 2.5D CSS 3D tilt,
 * parallax elevation, and layer controls — zero conflicts with TactileCanvas.jsx.
 */
export default function InteractiveMap2D({
  floorplan,
  startRoomId,
  endRoomId,
  activeRoute = [],
  voiceEnabled,
  highContrast,
  onSelectRoom,
}) {
  const stageRef = useRef(null);
  const [depthMode, setDepthMode] = useState('flat');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.();
  }; // 'flat' | 'tilt'
  const [tilt, setTilt] = useState({ rx: 20, ry: -6 });

  const handlePointerMove = (e) => {
    if (depthMode !== 'tilt') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: 22 - ny * 14,
      ry: nx * 16,
    });
  };

  const resetTilt = () => setTilt({ rx: 20, ry: -6 });
  const hc = highContrast;

  return (
    <div ref={stageRef} className="flex h-full flex-col gap-2 bg-inherit">
      {/* Interactive 2D / 2.5D Relief Control Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] ${
          hc
            ? 'border-[#38BDF8]/50 bg-[#070B14] text-white'
            : 'border-[#141B2D]/25 bg-[#F8F6F0] text-[#141B2D]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Sparkles className={`h-3.5 w-3.5 ${hc ? 'text-[#FACC15]' : 'text-[#2563EB]'}`} />
          <span className="font-bold">Tactile &amp; Voice Map</span>
          <span className="hidden opacity-60 sm:inline">
            · Drag to hear rooms &amp; feel walls · {activeRoute.length} waypoints
          </span>
        </div>

        <div className="inline-flex rounded border border-current/25 p-0.5" role="group" aria-label="2D depth mode">
          <button
            type="button"
            onClick={() => setDepthMode('flat')}
            aria-pressed={depthMode === 'flat'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-0.5 font-bold transition ${
              depthMode === 'flat'
                ? hc
                  ? 'bg-[#FACC15] text-[#070B14]'
                  : 'bg-[#141B2D] text-[#E5F34A]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            <Layers className="h-3 w-3" />
            2D Flat
          </button>
          <button
            type="button"
            onClick={() => setDepthMode('tilt')}
            aria-pressed={depthMode === 'tilt'}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-0.5 font-bold transition ${
              depthMode === 'tilt'
                ? hc
                  ? 'bg-[#FACC15] text-[#070B14]'
                  : 'bg-[#141B2D] text-[#E5F34A]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            <Move3d className="h-3 w-3" />
            2.5D Relief
          </button>
        </div>
      </div>

      {/* Perspective Stage */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        className="relative flex-1 overflow-hidden rounded-lg p-1 sm:p-2"
        style={{ perspective: '1200px' }}
      >
        <div
          className="h-full w-full transition-transform duration-300 ease-out"
          style={
            depthMode === 'tilt'
              ? {
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(12px)`,
                  transformStyle: 'preserve-3d',
                  boxShadow: hc
                    ? '0 28px 60px rgba(56, 189, 248, 0.25), 0 0 0 2px #FACC15'
                    : '0 28px 55px rgba(20, 27, 45, 0.26), 0 8px 0 #141B2D',
                  borderRadius: '10px',
                }
              : undefined
          }
        >
          <TactileCanvas
            floorplan={floorplan}
            startRoomId={startRoomId}
            endRoomId={endRoomId}
            activeRoute={activeRoute}
            voiceEnabled={voiceEnabled}
            highContrast={highContrast}
            onSelectRoom={onSelectRoom}
          />
        </div>

        {depthMode === 'tilt' && (
          <div className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded border border-[#141B2D] bg-[#141B2D]/90 px-2 py-1 font-mono text-[10px] font-bold text-[#E5F34A]">
            <Box className="h-3 w-3" />
            2.5D Embossed View — Move pointer to tilt
          </div>
        )}
      </div>
    </div>
  );
}