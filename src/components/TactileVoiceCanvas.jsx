import { useEffect, useRef, useState, useCallback } from 'react';
import { Volume2, VolumeX, Radio, Square, Play } from 'lucide-react';
import { ROOM_TYPE_META } from '../data/sampleFloorplans';

function distToRectEdge(px, py, r) {
  const inside = px >= r.x && px <= r.x + r.width && py >= r.y && py <= r.y + r.height;
  if (!inside) return Infinity;
  return Math.min(px - r.x, r.x + r.width - px, py - r.y, r.y + r.height - py);
}

function distToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
  let t = ((px - a.x) * dx + (py - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

export default function TactileVoiceCanvas({
  floorplan,
  startRoomId,
  endRoomId,
  activeRoute = [],
  instructions = [],
  soundEnabled = true,
  onToggleSound,
  onSelectRoom,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const pointerRef = useRef({ active: false, x: 500, y: 500, onWall: false, onRoute: false });
  const lastZoneRef = useRef(null);
  const lastWallCueRef = useRef(0);
  const lastRouteCueRef = useRef(0);
  const lastSpeakRef = useRef(0);
  const rippleRef = useRef([]);
  const sizeRef = useRef({ w: 600, h: 480, pad: 34, scale: 0.42, offsetX: 90, offsetY: 30 });

  const [announcedText, setAnnouncedText] = useState(
    'Drag finger or mouse across the map to feel walls and hear rooms aloud.'
  );
  const [activeCue, setActiveCue] = useState('idle');
  const [isSpeakingDirections, setIsSpeakingDirections] = useState(false);

  const ensureAudioCtx = useCallback(() => {
    if (!soundEnabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [soundEnabled]);

  const playTone = useCallback(
    (freq, duration = 0.08, type = 'sine', gainPeak = 0.1) => {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration + 0.02);
      } catch {
        // Ignore restricted audio environments
      }
    },
    [ensureAudioCtx]
  );

  const speak = useCallback(
    (text, priority = false) => {
      if (!soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const now = Date.now();
      if (!priority && now - lastSpeakRef.current < 650) return;
      lastSpeakRef.current = now;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.rate = 1.04;
        utt.pitch = 1.0;
        utt.onend = () => {
          if (priority) setIsSpeakingDirections(false);
        };
        utt.onerror = () => {
          if (priority) setIsSpeakingDirections(false);
        };
        window.speechSynthesis.speak(utt);
      } catch {
        setIsSpeakingDirections(false);
      }
    },
    [soundEnabled]
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeakingDirections(false);
  }, []);

  const readDirectionsAloud = useCallback(() => {
    if (!instructions || instructions.length === 0) {
      setAnnouncedText('Select a start and destination to hear step-by-step directions.');
      return;
    }
    if (!soundEnabled) {
      setAnnouncedText('Sound is muted. Enable Audio & Voice to listen.');
      return;
    }
    setIsSpeakingDirections(true);
    setAnnouncedText(`Reading ${instructions.length} landmark steps aloud…`);
    speak(instructions.join(' '), true);
  }, [instructions, soundEnabled, speak]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (audioCtxRef.current && audioCtxRef.current.close) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopSpeech]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    let rafId = null;

    const resize = () => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const gw = floorplan?.gridWidth || 1000;
      const gh = floorplan?.gridHeight || 1000;
      const pad = w < 480 ? 22 : 34;
      const scale = Math.min((w - pad * 2) / gw, (h - pad * 2) / gh);
      const offsetX = (w - gw * scale) / 2;
      const offsetY = (h - gh * scale) / 2;
      sizeRef.current = { w, h, pad, scale, offsetX, offsetY };
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const { w, h, scale, offsetX, offsetY } = sizeRef.current;
      const gw = floorplan?.gridWidth || 1000;
      const gh = floorplan?.gridHeight || 1000;

      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      for (let gx = 0; gx <= gw; gx += 100) {
        for (let gy = 0; gy <= gh; gy += 100) {
          ctx.fillRect(offsetX + gx * scale - 1, offsetY + gy * scale - 1, 2, 2);
        }
      }

      ctx.strokeStyle = '#E5F34A';
      ctx.lineWidth = 3;
      ctx.strokeRect(offsetX, offsetY, gw * scale, gh * scale);

      const rooms = Array.isArray(floorplan?.rooms) ? floorplan.rooms : [];
      rooms.forEach((room) => {
        const meta = ROOM_TYPE_META[room.type] || ROOM_TYPE_META.room;
        const rx = offsetX + room.x * scale;
        const ry = offsetY + room.y * scale;
        const rw = room.width * scale;
        const rh = room.height * scale;
        const isStart = room.id === startRoomId;
        const isEnd = room.id === endRoomId;
        const isActive = lastZoneRef.current === room.id && pointerRef.current.active;

        ctx.fillStyle = isActive
          ? 'rgba(229, 243, 74, 0.24)'
          : isStart
            ? 'rgba(16, 185, 129, 0.30)'
            : isEnd
              ? 'rgba(245, 158, 11, 0.30)'
              : meta.tactileFill;
        ctx.fillRect(rx, ry, rw, rh);

        if (room.type === 'exit' || room.type === 'stairs' || room.type === 'elevator') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(rx, ry, rw, rh);
          ctx.clip();
          ctx.strokeStyle =
            isStart || room.type === 'exit' ? 'rgba(52, 211, 153, 0.25)' : 'rgba(251, 191, 36, 0.22)';
          ctx.lineWidth = 2;
          for (let d = -rh; d < rw + rh; d += 14) {
            ctx.beginPath();
            ctx.moveTo(rx + d, ry);
            ctx.lineTo(rx + d - rh, ry + rh);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.strokeStyle = isActive
          ? '#E5F34A'
          : isStart
            ? '#34D399'
            : isEnd
              ? '#FBBF24'
              : meta.tactileStroke;
        ctx.lineWidth = room.type === 'corridor' ? 2 : isActive || isStart || isEnd ? 4.5 : 3.2;
        if (room.type === 'corridor') ctx.setLineDash([8, 5]);
        else ctx.setLineDash([]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);

        ctx.fillStyle = isActive ? '#E5F34A' : '#FFFFFF';
        const fontSize = Math.max(9.5, Math.min(13, rw / 8.5));
        ctx.font = `700 ${fontSize}px "Space Grotesk", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = room.name.length > 15 ? `${room.name.slice(0, 13)}…` : room.name;
        ctx.fillText(label, rx + rw / 2, ry + rh / 2 - (isStart || isEnd ? 6 : 0));

        if (isStart || isEnd) {
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.fillStyle = isStart ? '#34D399' : '#FBBF24';
          ctx.fillText(isStart ? 'START' : 'DEST', rx + rw / 2, ry + rh / 2 + 10);
        }
      });

      if (Array.isArray(activeRoute) && activeRoute.length >= 2) {
        ctx.save();
        ctx.strokeStyle = '#E5F34A';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([12, 8]);
        ctx.shadowColor = '#E5F34A';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        activeRoute.forEach((p, idx) => {
          const px = offsetX + p.x * scale;
          const py = offsetY + p.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        const s = activeRoute[0];
        const e = activeRoute[activeRoute.length - 1];
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(offsetX + s.x * scale, offsetY + s.y * scale, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(offsetX + e.x * scale, offsetY + e.y * scale, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const now = performance.now();
      rippleRef.current = rippleRef.current.filter((rp) => now - rp.t < 520);
      rippleRef.current.forEach((rp) => {
        const p = (now - rp.t) / 520;
        const r = 10 + p * 46;
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(offsetX + rp.x * scale, offsetY + rp.y * scale, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      if (pointerRef.current.active) {
        const cx = offsetX + pointerRef.current.x * scale;
        const cy = offsetY + pointerRef.current.y * scale;
        const ringColor = pointerRef.current.onWall
          ? '#38BDF8'
          : pointerRef.current.onRoute
            ? '#E5F34A'
            : '#FFFFFF';

        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, pointerRef.current.onWall ? 18 : 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = ringColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [floorplan, startRoomId, endRoomId, activeRoute]);

  const handleExplorePointer = useCallback(
    (e, isTap = false) => {
      const canvas = canvasRef.current;
      if (!canvas || !floorplan?.rooms?.length) return;
      const rect = canvas.getBoundingClientRect();
      const { scale, offsetX, offsetY } = sizeRef.current;
      const bx = (e.clientX - rect.left - offsetX) / scale;
      const by = (e.clientY - rect.top - offsetY) / scale;

      pointerRef.current.active = true;
      pointerRef.current.x = bx;
      pointerRef.current.y = by;

      const hitRoom = floorplan.rooms.find(
        (r) => bx >= r.x && bx <= r.x + r.width && by >= r.y && by <= r.y + r.height
      );

      let nearRoute = false;
      if (Array.isArray(activeRoute) && activeRoute.length >= 2) {
        for (let i = 0; i < activeRoute.length - 1; i++) {
          if (distToSegment(bx, by, activeRoute[i], activeRoute[i + 1]) <= 28) {
            nearRoute = true;
            break;
          }
        }
      }
      pointerRef.current.onRoute = nearRoute;

      const now = Date.now();
      let onWall = false;
      if (hitRoom && hitRoom.type !== 'corridor') {
        if (distToRectEdge(bx, by, hitRoom) <= 18) onWall = true;
      } else if (!hitRoom) {
        if (
          bx >= -18 &&
          bx <= (floorplan.gridWidth || 1000) + 18 &&
          by >= -18 &&
          by <= (floorplan.gridHeight || 1000) + 18
        ) {
          onWall = true;
        }
      }
      pointerRef.current.onWall = onWall;

      if (onWall && now - lastWallCueRef.current > 190) {
        lastWallCueRef.current = now;
        playTone(98, 0.065, 'triangle', 0.14);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(25);
          } catch {
            // ignore
          }
        }
        rippleRef.current.push({ x: bx, y: by, color: '#38BDF8', t: performance.now() });
        setActiveCue('wall');
      }

      if (nearRoute && now - lastRouteCueRef.current > 360) {
        lastRouteCueRef.current = now;
        playTone(659.25, 0.09, 'sine', 0.07);
        setActiveCue('route');
      }

      if (hitRoom) {
        if (lastZoneRef.current !== hitRoom.id || isTap) {
          lastZoneRef.current = hitRoom.id;
          const meta = ROOM_TYPE_META[hitRoom.type] || ROOM_TYPE_META.room;
          const role =
            hitRoom.id === startRoomId
              ? ' — Starting point'
              : hitRoom.id === endRoomId
                ? ' — Destination'
                : '';
          const msg = `${hitRoom.name}, ${meta.label}${role}`;
          setAnnouncedText(msg);
          setActiveCue('room');
          playTone(meta.freq, 0.11, 'sine', 0.11);
          rippleRef.current.push({ x: bx, y: by, color: '#E5F34A', t: performance.now() });
          speak(msg, isTap);
        }
        if (isTap && typeof onSelectRoom === 'function') onSelectRoom(hitRoom);
      } else if (lastZoneRef.current !== null) {
        lastZoneRef.current = null;
        setAnnouncedText('Wall boundary / exterior space.');
      }
    },
    [floorplan, activeRoute, startRoomId, endRoomId, playTone, speak, onSelectRoom]
  );

  return (
    <div className="tactile-scope relative w-full h-full min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] bg-[#070B14] text-white flex flex-col overflow-hidden rounded-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0F172A] border-b border-[#38BDF8]/50">
        <div className="flex items-center gap-2 min-w-0">
          <Radio
            className={`w-4 h-4 shrink-0 ${
              activeCue === 'wall'
                ? 'text-[#38BDF8]'
                : activeCue === 'route'
                  ? 'text-[#E5F34A]'
                  : 'text-[#34D399]'
            }`}
          />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E5F34A] truncate">
            Tactile &amp; Voice Explorer · AAA Contrast
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={isSpeakingDirections ? stopSpeech : readDirectionsAloud}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold bg-[#E5F34A] text-[#070B14] border border-[#E5F34A] hover:bg-white transition cursor-pointer"
          >
            {isSpeakingDirections ? (
              <>
                <Square className="w-3 h-3 fill-current" /> Stop
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" /> Read Route
              </>
            )}
          </button>

          {typeof onToggleSound === 'function' && (
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute tactile audio and voice' : 'Unmute tactile audio and voice'}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold border transition cursor-pointer ${
                soundEnabled
                  ? 'bg-[#070B14] text-[#38BDF8] border-[#38BDF8]'
                  : 'bg-[#DC2626] text-white border-[#DC2626]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} className="relative flex-1 min-h-[300px] w-full">
        <canvas
          ref={canvasRef}
          className="block w-full h-full touch-none cursor-crosshair"
          role="application"
          aria-label={`Tactile audio map of ${floorplan?.name || 'building'}. Drag across the surface to trigger wall vibration cues and spoken room names.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            handleExplorePointer(e, true);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch' || e.pointerType === 'mouse') {
              handleExplorePointer(e, false);
            }
          }}
          onPointerUp={() => {
            pointerRef.current.active = false;
          }}
          onPointerLeave={() => {
            pointerRef.current.active = false;
            setActiveCue('idle');
          }}
        />
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0F172A] border-t border-[#38BDF8]/50 text-xs"
        aria-live="polite"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase border shrink-0 ${
              activeCue === 'wall'
                ? 'bg-[#38BDF8] text-[#070B14] border-[#38BDF8]'
                : activeCue === 'route'
                  ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                  : 'bg-[#070B14] text-[#34D399] border-[#34D399]'
            }`}
          >
            {activeCue === 'wall' ? 'Wall Buzz' : activeCue === 'route' ? 'On Route' : 'Voice'}
          </span>
          <span className="text-white font-medium truncate">{announcedText}</span>
        </div>
        <span className="hidden sm:inline font-mono text-[10px] text-[#94A3B8] shrink-0">
          Walls buzz · Rooms speak · Lime path chimes
        </span>
      </div>
    </div>
  );
}