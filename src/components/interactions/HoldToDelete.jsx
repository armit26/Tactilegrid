import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';

/**
 * 2. HoldToDelete — Press & hold 1.2s (mouse, touch, or Space/Enter)
 * fills a radial SVG ring with subtle micro-shake, triggers onConfirm,
 * and rewinds smoothly on early release.
 */
export default function HoldToDelete({
  label = 'Hold to clear',
  onConfirm,
  duration = 1200,
  disabled = false,
  compact = false,
  className = '',
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const confirmedRef = useRef(false);

  const radius = compact ? 8 : 9;
  const circumference = 2 * Math.PI * radius;

  const stopHold = useCallback((reset = true) => {
    setHolding(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (reset) {
      setProgress(0);
    }
    confirmedRef.current = false;
  }, []);

  const startHold = useCallback(() => {
    if (disabled || holding) return;
    confirmedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now) => {
      const p = Math.min(1, (now - startRef.current) / duration);
      setProgress(p);
      if (p >= 1) {
        if (!confirmedRef.current) {
          confirmedRef.current = true;
          onConfirm?.();
        }
        stopHold(true);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holding, duration, onConfirm, stopHold]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-label={`${label} (press and hold for ${(duration / 1000).toFixed(1)} seconds)`}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startHold();
      }}
      onPointerUp={() => stopHold(true)}
      onPointerLeave={() => stopHold(true)}
      onPointerCancel={() => stopHold(true)}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          stopHold(true);
        }
      }}
      onBlur={() => stopHold(true)}
      animate={
        holding
          ? { x: [0, -1.5, 1.5, -1, 1, 0], scale: 0.98 }
          : { x: 0, scale: 1 }
      }
      transition={
        holding
          ? { x: { repeat: Infinity, duration: 0.22 }, scale: { duration: 0.1 } }
          : { duration: 0.15 }
      }
      className={`relative inline-flex items-center gap-2 border border-[#141B2D] font-mono font-semibold select-none overflow-hidden cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${holding ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]' : 'bg-white text-[#DC2626] hover:bg-[#FEF2F2]'} ${className}`}
    >
      {/* Background sweep fill */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-[#DC2626]/14 pointer-events-none"
        style={{ width: `${progress * 100}%` }}
      />

      {/* Radial SVG Ring */}
      <span className="relative z-10 inline-flex items-center justify-center w-5 h-5 shrink-0">
        <svg className="w-5 h-5 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r={radius}
            fill="none"
            stroke="rgba(220, 38, 38, 0.2)"
            strokeWidth="2.5"
          />
          <circle
            cx="12"
            cy="12"
            r={radius}
            fill="none"
            stroke="#DC2626"
            strokeWidth="2.5"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
          />
        </svg>
        <Trash2 className="w-2.5 h-2.5 absolute" />
      </span>

      <span className="relative z-10 whitespace-nowrap">
        {holding ? `Hold… ${Math.round(progress * 100)}%` : label}
      </span>
    </motion.button>
  );
}