import { useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * 10. LiquidHeart — Bookmark / pin favorite room button with liquid wave SVG
 * clip-path fill, subtle dot burst, and animated counter roll.
 */
export default function LiquidHeart({
  active = false,
  count = 0,
  onToggle,
  ariaLabel = 'Bookmark room',
  dark = false,
}) {
  const clipId = useId();
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e) => {
    e.stopPropagation();
    if (!active) setBurstKey((k) => k + 1);
    onToggle?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center gap-1 px-1.5 py-1 border text-[10px] font-mono font-bold cursor-pointer transition-colors shrink-0 ${
        active
          ? dark
            ? 'bg-[#E5F34A]/15 border-[#E5F34A] text-[#E5F34A]'
            : 'bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]'
          : dark
            ? 'bg-transparent border-[#38BDF8]/40 text-[#94A3B8] hover:border-[#E5F34A]'
            : 'bg-white border-[#141B2D]/25 text-[#475569] hover:border-[#141B2D]'
      }`}
    >
      <span className="relative w-4 h-4 inline-flex items-center justify-center">
        {/* Burst dots on activate */}
        <AnimatePresence>
          {burstKey > 0 && active && (
            <motion.span
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
            >
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1 }}
                  animate={{
                    x: Math.cos((deg * Math.PI) / 180) * 11,
                    y: Math.sin((deg * Math.PI) / 180) * 11,
                    scale: 0.2,
                  }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className={`absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 w-1 h-1 rounded-full ${
                    dark ? 'bg-[#E5F34A]' : 'bg-[#DC2626]'
                  }`}
                />
              ))}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Heart with SVG liquid wave clip-path */}
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <motion.rect
              x="-2"
              width="28"
              height="26"
              fill={dark ? '#E5F34A' : '#DC2626'}
              initial={false}
              animate={{ y: active ? -1 : 25 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            />
          </g>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </span>

      <span className="relative h-3.5 overflow-hidden inline-flex items-center tabular-nums">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={count}
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}