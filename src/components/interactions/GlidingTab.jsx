import { motion } from 'framer-motion';

/**
 * 3. GlidingTab — Framer Motion layoutId sliding pill tab bar.
 */
export default function GlidingTab({
  tabs = [],
  activeId,
  onChange,
  layoutId = 'gliding-tab-pill',
  ariaLabel = 'Tabs',
  dark = false,
  className = '',
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-1 border gap-0.5 overflow-x-auto max-w-full ${
        dark
          ? 'bg-[#070B14] border-[#38BDF8]/50'
          : 'bg-[#ECE7DC] border-[#141B2D]'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.id)}
            className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] sm:text-xs font-mono font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              isActive
                ? dark
                  ? 'text-[#070B14]'
                  : 'text-[#E5F34A]'
                : dark
                  ? 'text-[#CBD5E1] hover:text-white'
                  : 'text-[#141B2D] hover:text-[#2563EB]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={`absolute inset-0 -z-10 ${
                  dark ? 'bg-[#E5F34A]' : 'bg-[#141B2D]'
                }`}
              />
            )}
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`text-[10px] px-1 border ${
                  isActive
                    ? dark
                      ? 'border-[#070B14]/40 text-[#070B14]'
                      : 'border-[#E5F34A]/50 text-[#E5F34A]'
                    : dark
                      ? 'border-[#38BDF8]/40 text-[#38BDF8]'
                      : 'border-[#141B2D]/30 text-[#475569]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}