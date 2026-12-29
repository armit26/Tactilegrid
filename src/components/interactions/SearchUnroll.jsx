import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { ROOM_TYPE_META } from '../../data/sampleFloorplans';

/**
 * 7. SearchUnroll — Compact circular search icon that unrolls into a pill input
 * for live case-insensitive search across room names & types.
 */
export default function SearchUnroll({ rooms = [], onSelectRoom, dark = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const wrapRef = useRef(null);

  const normalized = query.trim().toLowerCase();
  const matches = normalized
    ? rooms.filter(
        (r) =>
          r.name.toLowerCase().includes(normalized) ||
          r.type.toLowerCase().includes(normalized)
      )
    : rooms.slice(0, 5);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex items-center">
      <motion.div
        animate={{ width: open ? 236 : 36 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className={`h-9 flex items-center border overflow-hidden rounded-full ${
          dark
            ? 'bg-[#0F172A] border-[#38BDF8] text-white'
            : 'bg-white border-[#141B2D] text-[#141B2D]'
        } ${open ? 'shadow-[3px_3px_0_#141B2D] px-2' : 'justify-center'}`}
      >
        <button
          type="button"
          onClick={() => {
            if (!open) setOpen(true);
            else inputRef.current?.focus();
          }}
          aria-label={open ? 'Search zones' : 'Open zone search'}
          aria-expanded={open}
          className="inline-flex items-center justify-center w-6 h-6 shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        {open && (
          <>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find room or type…"
              aria-label="Search rooms and zone types"
              className="flex-1 min-w-0 bg-transparent px-1.5 text-xs font-mono outline-none placeholder:opacity-50"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="inline-flex items-center justify-center w-5 h-5 rounded-full hover:bg-[#E5F34A] hover:text-[#141B2D] cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="inline-flex items-center justify-center w-5 h-5 rounded-full opacity-60 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </>
        )}
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className={`absolute right-0 top-11 z-50 w-64 sm:w-72 border p-1.5 max-h-72 overflow-y-auto arch-scroll ${
              dark
                ? 'bg-[#0F172A] border-[#E5F34A] text-white shadow-[4px_4px_0_#38BDF8]'
                : 'bg-white border-[#141B2D] text-[#141B2D] shadow-[4px_4px_0_#141B2D]'
            }`}
          >
            <div className="flex items-center justify-between px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-70 border-b border-current/15">
              <span>{normalized ? 'Matches' : 'Quick jump'}</span>
              <span>
                {normalized ? `${matches.length} found` : `${rooms.length} zones`}
              </span>
            </div>

            {matches.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs font-mono opacity-75">
                No zones match &ldquo;{query}&rdquo;.
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="block mx-auto mt-2 underline font-bold cursor-pointer"
                >
                  Reset search
                </button>
              </div>
            ) : (
              <div className="pt-1 flex flex-col gap-0.5">
                {matches.map((room) => {
                  const meta = ROOM_TYPE_META[room.type] || ROOM_TYPE_META.room;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        onSelectRoom?.(room);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                        dark
                          ? 'hover:bg-[#E5F34A] hover:text-[#070B14]'
                          : 'hover:bg-[#E5F34A] hover:text-[#141B2D]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 border border-black/30 shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-medium truncate">{room.name}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] opacity-70 shrink-0">
                        {meta.label}
                        <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}