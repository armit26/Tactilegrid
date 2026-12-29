import { AnimatePresence, motion } from 'framer-motion';

/**
 * 5. SkeletonHandoff — Exact-geometry shimmer skeleton overlay crossfading
 * smoothly with live content during map switching, Vision parsing, and refresh.
 */
export default function SkeletonHandoff({
  loading = false,
  variant = 'canvas', // canvas | list | cards
  dark = false,
  label = 'Loading blueprint…',
  children,
}) {
  const shimmer = dark ? 'tg-skeleton-dark' : 'tg-skeleton';

  return (
    <div className="relative w-full h-full">
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            aria-label={label}
            className={`w-full h-full p-4 ${
              dark ? 'bg-[#070B14] text-[#E5F34A]' : 'bg-[#EFEAE0] text-[#141B2D]'
            }`}
          >
            {variant === 'canvas' && (
              <div className="w-full h-full min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className={`h-7 w-32 border ${dark ? 'border-[#38BDF8]/40' : 'border-[#141B2D]/20'} ${shimmer}`} />
                  <div className="flex gap-2">
                    <div className={`h-7 w-16 ${shimmer}`} />
                    <div className={`h-7 w-16 ${shimmer}`} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 flex-1 items-center max-w-xl w-full mx-auto">
                  <div className={`h-24 ${shimmer}`} />
                  <div className={`h-44 ${shimmer}`} />
                  <div className={`h-24 ${shimmer}`} />
                  <div className={`h-20 ${shimmer}`} />
                  <div className={`h-14 ${shimmer}`} />
                  <div className={`h-20 ${shimmer}`} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                    {label}
                  </span>
                  <div className={`h-6 w-28 ${shimmer}`} />
                </div>
              </div>
            )}

            {variant === 'list' && (
              <div className="flex flex-col gap-2.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className={`h-14 w-full border ${dark ? 'border-[#38BDF8]/25' : 'border-[#141B2D]/15'} ${shimmer}`} />
                ))}
              </div>
            )}

            {variant === 'cards' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`h-24 w-full border ${dark ? 'border-[#38BDF8]/25' : 'border-[#141B2D]/15'} ${shimmer}`} />
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="w-full h-full"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}