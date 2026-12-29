import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * 8. DragTilt — Interactive spotlight blueprint preview card with pointer-driven
 * 3D perspective tilt and horizontal drag velocity tilt/snap-back.
 */
export default function DragTilt({ children, className = '', onClick, active = false, ariaLabel }) {
  const ref = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const dragX = useMotionValue(0);

  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 300, damping: 24 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 300, damping: 24 });
  const dragTiltZ = useSpring(useTransform(dragX, [-80, 80], [-4, 4]), { stiffness: 360, damping: 24 });

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const reset = () => {
    mx.set(0);
    my.set(0);
    dragX.set(0);
  };

  return (
    <div style={{ perspective: 900 }} className="w-full">
      <motion.div
        ref={ref}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={ariaLabel}
        aria-pressed={onClick ? active : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onClick();
          }
        }}
        onPointerMove={handleMove}
        onPointerLeave={reset}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.14}
        style={{
          x: dragX,
          rotateX,
          rotateY,
          rotateZ: dragTiltZ,
          transformStyle: 'preserve-3d',
        }}
        whileTap={{ scale: 0.98 }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}