import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCw } from 'lucide-react';

/**
 * 9. ElasticPull — Damped rubber-band overscroll pull wrapper on the rooms &
 * directions list that triggers onRefresh when pulled past threshold.
 */
export default function ElasticPull({ onRefresh, dark = false, children, className = '' }) {
  const scrollRef = useRef(null);
  const startYRef = useRef(null);
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const THRESHOLD = 62;

  const onPointerDown = (e) => {
    if (scrollRef.current && scrollRef.current.scrollTop <= 0) {
      startYRef.current = e.clientY;
    } else {
      startYRef.current = null;
    }
  };

  const onPointerMove = (e) => {
    if (startYRef.current === null || refreshing) return;
    if (scrollRef.current && scrollRef.current.scrollTop > 0) {
      startYRef.current = null;
      setPullY(0);
      return;
    }
    const raw = e.clientY - startYRef.current;
    if (raw > 0) {
      // Damped rubber-band curve
      const damped = Math.min(86, raw * 0.48);
      setPullY(damped);
    } else {
      setPullY(0);
    }
  };

  const onPointerUp = async () => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    if (pullY >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullY(44);
      try {
        await Promise.resolve(onRefresh?.());
      } finally {
        setTimeout(() => {
          setRefreshing(false);
          setPullY(0);
        }, 320);
      }
    } else {
      setPullY(0);
    }
  };

  const ready = pullY >= THRESHOLD;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {/* Elastic pull indicator */}
      <div
        aria-live="polite"
        className={`flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-wider overflow-hidden transition-opacity ${
          pullY > 4 || refreshing ? 'opacity-100' : 'opacity-0'
        } ${dark ? 'text-[#E5F34A]' : 'text-[#2563EB]'}`}
        style={{ height: Math.max(0, pullY) }}
      >
        <motion.span
          animate={{ rotate: refreshing ? 360 : ready ? 180 : (pullY / THRESHOLD) * 180 }}
          transition={
            refreshing ? { repeat: Infinity, duration: 0.7, ease: 'linear' } : { duration: 0.1 }
          }
          className="inline-flex"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </motion.span>
        <span>{refreshing ? 'Refreshing blueprint…' : ready ? 'Release to refresh' : 'Pull to refresh'}</span>
      </div>

      <div
        ref={scrollRef}
        className="overflow-y-auto arch-scroll max-h-[380px] pr-1"
      >
        {children}
      </div>
    </div>
  );
}