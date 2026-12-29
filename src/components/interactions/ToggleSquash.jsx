import { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 1. ToggleSquash — Tactile physical toggle switch.
 * Thumb visibly squashes (scaleX: 1.24, scaleY: 0.80) on press/travel with spring rebound.
 */
export default function ToggleSquash({
  checked,
  onChange,
  labelLeft,
  labelRight,
  ariaLabel = 'Toggle switch',
  compact = false,
  darkTrack = false,
}) {
  const [pressed, setPressed] = useState(false);

  const trackW = compact ? 44 : 56;
  const trackH = compact ? 24 : 30;
  const thumbSize = compact ? 16 : 22;
  const travel = trackW - thumbSize - 6;

  return (
    <div className="inline-flex items-center gap-2">
      {labelLeft && (
        <span
          className={`text-[11px] sm:text-xs font-mono font-semibold select-none ${
            !checked ? 'opacity-100' : 'opacity-50'
          }`}
        >
          {labelLeft}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        onClick={() => onChange?.(!checked)}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            setPressed(true);
            setTimeout(() => setPressed(false), 140);
          }
        }}
        className={`relative inline-flex items-center rounded-full border border-[#141B2D] cursor-pointer transition-colors shrink-0 ${
          checked
            ? 'bg-[#070B14] border-[#E5F34A]'
            : darkTrack
              ? 'bg-[#1E293B]'
              : 'bg-[#E2E8F0]'
        }`}
        style={{ width: trackW, height: trackH, padding: 2 }}
      >
        <motion.span
          layout
          animate={{
            x: checked ? travel : 0,
            scaleX: pressed ? 1.24 : 1,
            scaleY: pressed ? 0.8 : 1,
          }}
          transition={{
            x: { type: 'spring', stiffness: 520, damping: 28 },
            scaleX: { type: 'spring', stiffness: 650, damping: 20 },
            scaleY: { type: 'spring', stiffness: 650, damping: 20 },
          }}
          className={`block rounded-full border border-[#141B2D] ${
            checked ? 'bg-[#E5F34A]' : 'bg-[#FFFFFF]'
          }`}
          style={{
            width: thumbSize,
            height: thumbSize,
            transformOrigin: checked ? 'right center' : 'left center',
          }}
        />
      </button>
      {labelRight && (
        <span
          className={`text-[11px] sm:text-xs font-mono font-semibold select-none ${
            checked ? 'opacity-100' : 'opacity-50'
          }`}
        >
          {labelRight}
        </span>
      )}
    </div>
  );
}