import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

/**
 * 6. ButtonToProgress — Morphs action button into a progress fill bar -> checkmark
 * confirmation state ("Downloaded!" / "Blueprint Ready!") -> resets cleanly.
 */
export default function ButtonToProgress({
  idleLabel = 'Export',
  workingLabel = 'Processing…',
  doneLabel = 'Done!',
  icon: Icon,
  onAction,
  disabled = false,
  variant = 'primary', // primary | lime | dark
  className = '',
  duration = 850,
}) {
  const [phase, setPhase] = useState('idle'); // idle | working | done
  const [pct, setPct] = useState(0);
  const timerRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled || phase !== 'idle') return;
    setPhase('working');
    setPct(0);

    const start = performance.now();
    const animateProgress = (now) => {
      const p = Math.min(94, ((now - start) / duration) * 94);
      setPct(p);
      if (p < 94) {
        rafRef.current = requestAnimationFrame(animateProgress);
      }
    };
    rafRef.current = requestAnimationFrame(animateProgress);

    try {
      await Promise.resolve(onAction?.());
      const elapsed = performance.now() - start;
      const wait = Math.max(0, duration - elapsed);
      await new Promise((r) => {
        timerRef.current = setTimeout(r, wait);
      });
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setPct(100);
      setPhase('done');
      timerRef.current = setTimeout(() => {
        setPhase('idle');
        setPct(0);
      }, 1700);
    } catch {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setPhase('idle');
      setPct(0);
    }
  };

  const baseStyles =
    variant === 'lime'
      ? 'bg-[#E5F34A] text-[#141B2D] border-[#141B2D]'
      : variant === 'dark'
        ? 'bg-[#141B2D] text-white border-[#141B2D]'
        : 'bg-[#2563EB] text-white border-[#141B2D]';

  return (
    <motion.button
      type="button"
      disabled={disabled || phase === 'working'}
      onClick={handleClick}
      whileTap={phase === 'idle' ? { scale: 0.97 } : undefined}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden border px-3.5 py-2 font-mono text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-shadow hover:shadow-[3px_3px_0_#141B2D] ${
        phase === 'done' ? 'bg-[#10B981] text-[#070B14] border-[#141B2D]' : baseStyles
      } ${className}`}
      aria-live="polite"
    >
      {phase === 'working' && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-[#E5F34A]/35"
          style={{ width: `${pct}%` }}
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'idle' && (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="relative z-10 inline-flex items-center gap-1.5"
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            {idleLabel}
          </motion.span>
        )}

        {phase === 'working' && (
          <motion.span
            key="working"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="relative z-10 inline-flex items-center gap-1.5"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{workingLabel}</span>
            <span className="tabular-nums opacity-85">{Math.round(pct)}%</span>
          </motion.span>
        )}

        {phase === 'done' && (
          <motion.span
            key="done"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: 'spring', stiffness: 480, damping: 24 }}
            className="relative z-10 inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[3] shrink-0" />
            {doneLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}