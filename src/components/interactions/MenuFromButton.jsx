import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X } from 'lucide-react';

/**
 * 4. MenuFromButton — Floating "+ Quick Actions" FAB that physically morphs
 * and expands from its own origin into an action menu. Closes on Escape or outside click.
 */
export default function MenuFromButton({ actions = [], label = 'Quick Actions', dark = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onClickOutside);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence mode="wait">
        {open && (
          <motion.div
            key="menu-panel"
            initial={{ opacity: 0, scale: 0.45, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.55, y: 12 }}
            transition={{ type: 'spring', stiffness: 440, damping: 28 }}
            style={{ transformOrigin: 'bottom right' }}
            role="menu"
            aria-label={label}
            className={`mb-2.5 w-60 border p-1.5 ${
              dark
                ? 'bg-[#0F172A] border-[#E5F34A] shadow-[4px_4px_0_#38BDF8] text-white'
                : 'bg-white border-[#141B2D] shadow-[4px_4px_0_#141B2D] text-[#141B2D]'
            }`}
          >
            <div className={`px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider border-b ${
              dark ? 'border-[#38BDF8]/40 text-[#E5F34A]' : 'border-[#141B2D]/20 text-[#475569]'
            }`}>
              {label}
            </div>
            <div className="pt-1 flex flex-col gap-0.5">
              {actions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      action.onClick?.();
                      setOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-left text-xs font-mono font-semibold cursor-pointer transition-colors ${
                      dark
                        ? 'hover:bg-[#E5F34A] hover:text-[#070B14]'
                        : 'hover:bg-[#E5F34A] hover:text-[#141B2D]'
                    }`}
                  >
                    {Icon && <Icon className="w-4 h-4 shrink-0" />}
                    <span className="truncate">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={open ? 'Close quick actions menu' : 'Open quick actions menu'}
        whileTap={{ scale: 0.92 }}
        className={`inline-flex items-center gap-2 px-4 py-3 border font-mono text-xs font-bold uppercase tracking-wider cursor-pointer ${
          dark
            ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A] shadow-[4px_4px_0_#38BDF8]'
            : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D] shadow-[4px_4px_0_#2563EB]'
        }`}
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          className="inline-flex"
        >
          {open ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </motion.span>
        <span className="hidden sm:inline">{open ? 'Close' : 'Quick Actions'}</span>
      </motion.button>
    </div>
  );
}