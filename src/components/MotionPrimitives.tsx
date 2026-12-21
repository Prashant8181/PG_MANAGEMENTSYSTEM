import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { formatINR } from '../utils/format';

export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.03,
    },
  },
};

export const itemReveal = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE_OUT_EXPO },
  },
};

/**
 * Shared dark-glass Recharts theme tokens (jewel tones for Midnight Obsidian).
 */
export const CHART_COLORS = {
  cyan: '#22D3EE',
  sky: '#38BDF8',
  blue: '#60A5FA',
  indigo: '#818CF8',
  violet: '#A78BFA',
  emerald: '#34D399',
  teal: '#2DD4BF',
  amber: '#FBBF24',
  orange: '#FB923C',
  rose: '#FB7185',
  slate: '#475569',
  grid: 'rgba(148, 163, 184, 0.12)',
  tick: '#94A3B8',
};

export const DARK_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(9, 15, 30, 0.94)',
  borderColor: 'rgba(34, 211, 238, 0.28)',
  borderRadius: '14px',
  borderWidth: '1px',
  boxShadow: '0 20px 44px -16px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255,255,255,0.04)',
  color: '#F1F5F9',
  backdropFilter: 'blur(12px)',
  fontSize: '12px',
};

/**
 * Smoothly counts a number from 0 (or previous value) to target using requestAnimationFrame.
 * Respects prefers-reduced-motion.
 */
export function AnimatedNumber({
  value,
  format = 'int',
  decimals = 0,
  duration = 680,
  className = '',
}: {
  value: number;
  format?: 'int' | 'inr' | 'percent';
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }
    const startVal = display;
    const diff = value - startVal;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + diff * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, prefersReduced, duration]);

  let text: string;
  if (format === 'inr') {
    text = formatINR(Math.round(display));
  } else if (format === 'percent') {
    text = `${display.toFixed(decimals)}%`;
  } else {
    text = Math.round(display).toLocaleString('en-IN');
  }

  return <span className={`tabular-nums ${className}`}>{text}</span>;
}

export type IconTone =
  | 'navy'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'teal'
  | 'violet'
  | 'slate';

const ICON_TONE_CLASSES: Record<IconTone, string> = {
  navy: 'bg-gradient-to-br from-cyan-400 to-blue-600 text-[#03101F] shadow-lg shadow-cyan-500/20',
  blue: 'bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-lg shadow-sky-500/20',
  emerald: 'bg-gradient-to-br from-emerald-400 to-teal-600 text-[#031812] shadow-lg shadow-emerald-500/20',
  amber: 'bg-gradient-to-br from-amber-300 to-orange-500 text-[#1E1002] shadow-lg shadow-amber-500/20',
  rose: 'bg-gradient-to-br from-rose-400 to-pink-600 text-white shadow-lg shadow-rose-500/20',
  indigo: 'bg-gradient-to-br from-indigo-400 to-violet-600 text-white shadow-lg shadow-indigo-500/20',
  teal: 'bg-gradient-to-br from-cyan-300 to-teal-500 text-[#031819] shadow-lg shadow-cyan-500/20',
  violet: 'bg-gradient-to-br from-violet-400 to-fuchsia-600 text-white shadow-lg shadow-violet-500/20',
  slate: 'bg-gradient-to-br from-slate-600 to-slate-800 text-slate-100 shadow-lg shadow-black/30',
};

const ICON_SOFT_CLASSES: Record<IconTone, string> = {
  navy: 'bg-cyan-400/12 text-cyan-300 border border-cyan-400/25',
  blue: 'bg-sky-400/12 text-sky-300 border border-sky-400/25',
  emerald: 'bg-emerald-400/12 text-emerald-300 border border-emerald-400/25',
  amber: 'bg-amber-400/12 text-amber-300 border border-amber-400/25',
  rose: 'bg-rose-400/12 text-rose-300 border border-rose-400/25',
  indigo: 'bg-indigo-400/12 text-indigo-300 border border-indigo-400/25',
  teal: 'bg-teal-400/12 text-teal-300 border border-teal-400/25',
  violet: 'bg-violet-400/12 text-violet-300 border border-violet-400/25',
  slate: 'bg-slate-400/12 text-slate-300 border border-slate-400/20',
};

export function KpiIconBox({
  tone = 'navy',
  variant = 'solid',
  size = 'md',
  children,
}: {
  tone?: IconTone;
  variant?: 'solid' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}) {
  const sizeCls =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const colorCls = variant === 'solid' ? ICON_TONE_CLASSES[tone] : ICON_SOFT_CLASSES[tone];
  return (
    <motion.div
      whileHover={{ scale: 1.1, rotate: -4 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
      className={`${sizeCls} ${colorCls} flex items-center justify-center shrink-0`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive dark-obsidian glass card with subtle border illumination on hover.
 */
export function InteractiveCard({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const base =
    'bg-[#0E172A]/85 backdrop-blur-md border border-white/[0.09] rounded-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05),0_12px_28px_-16px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-200 hover:border-cyan-400/35 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.09),0_18px_36px_-14px_rgba(34,211,238,0.16)]';
  if (onClick) {
    return (
      <motion.button
        type="button"
        variants={itemReveal}
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        onClick={onClick}
        className={`${base} text-left w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${className}`}
      >
        {children}
      </motion.button>
    );
  }
  return (
    <motion.div
      variants={itemReveal}
      whileHover={{ y: -2 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={`${base} ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cursor-tracking 3D tilt glass card with dynamic specular spotlight glare.
 */
export function Tilt3DCard({
  children,
  onClick,
  className = '',
  maxTilt = 8,
  glowColor = 'rgba(34, 211, 238, 0.16)',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  maxTilt?: number;
  glowColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const [hovered, setHovered] = useState(false);

  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 260,
    damping: 22,
    mass: 0.5,
  });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 260,
    damping: 22,
    mass: 0.5,
  });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawX.set(px - 0.5);
    rawY.set(py - 0.5);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handleLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) => `radial-gradient(240px circle at ${gx}% ${gy}%, ${glowColor}, transparent 72%)`
  );

  const baseCls =
    'relative h-full overflow-hidden bg-[#0E172A]/88 backdrop-blur-md border border-white/[0.09] rounded-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_14px_32px_-16px_rgba(0,0,0,0.82)] transition-[border-color,box-shadow] duration-250 hover:border-cyan-400/40 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_22px_42px_-14px_rgba(34,211,238,0.2)]';

  const inner = (
    <motion.div
      ref={cardRef}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: prefersReduced ? 0 : rotateX,
        rotateY: prefersReduced ? 0 : rotateY,
        transformStyle: 'preserve-3d',
      }}
      className={baseCls}
    >
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: glareBg,
            opacity: hovered ? 1 : 0,
          }}
        />
      )}
      <div className={`relative z-10 h-full ${className}`}>{children}</div>
    </motion.div>
  );

  return (
    <motion.div
      variants={itemReveal}
      style={{ perspective: 1100 }}
      className="h-full"
    >
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl"
        >
          {inner}
        </button>
      ) : (
        inner
      )}
    </motion.div>
  );
}

/**
 * Scroll-reactive 3D wrapper for charts: smoothly tilts in perspective, translates vertically,
 * and subtly breathes in scale as the user scrolls up and down the page.
 */
export function ScrollReactiveChart({
  children,
  className = '',
  parallax = 26,
  tilt = 5.5,
}: {
  children: ReactNode;
  className?: string;
  parallax?: number;
  tilt?: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    mass: 0.35,
  });

  const y = useTransform(smoothProgress, [0, 0.5, 1], [parallax, 0, -parallax]);
  const rotateX = useTransform(smoothProgress, [0, 0.5, 1], [tilt, 0, -tilt * 0.75]);
  const scale = useTransform(smoothProgress, [0, 0.45, 1], [0.965, 1, 0.985]);

  return (
    <div ref={ref} style={{ perspective: 1200 }} className={className}>
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                y,
                rotateX,
                scale,
                transformStyle: 'preserve-3d',
                willChange: 'transform',
              }
        }
        className="h-full"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Page transition wrapper for smooth tab switches inside main content.
 */
export function MotionPage({
  pageKey,
  children,
}: {
  pageKey: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated radial occupancy ring gauge tuned for Midnight Obsidian dark surfaces.
 */
export function OccupancyGauge({
  occupied,
  reserved,
  totalAvailable,
  size = 136,
  dark = true,
}: {
  occupied: number;
  reserved: number;
  totalAvailable: number;
  size?: number;
  dark?: boolean;
}) {
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(0, totalAvailable);
  const occRatio = safeTotal > 0 ? Math.min(1, occupied / safeTotal) : 0;
  const resRatio = safeTotal > 0 ? Math.min(1 - occRatio, reserved / safeTotal) : 0;
  const occLength = occRatio * circumference;
  const resLength = resRatio * circumference;
  const pct = safeTotal > 0 ? (occupied / safeTotal) * 100 : 0;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 drop-shadow-[0_0_16px_rgba(34,211,238,0.22)]">
        <defs>
          <linearGradient id="occRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="55%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={dark ? 'rgba(148,163,184,0.16)' : '#E2E8F0'}
          strokeWidth={stroke}
        />
        {resRatio > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#FBBF24"
            strokeWidth={stroke}
            strokeLinecap="round"
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${resLength} ${circumference}` }}
            style={{ strokeDashoffset: -occLength }}
            transition={{ duration: 0.9, delay: 0.2, ease: EASE_OUT_EXPO }}
          />
        )}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#occRingGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${circumference}` }}
          animate={{ strokeDasharray: `${occLength} ${circumference}` }}
          transition={{ duration: 0.95, ease: EASE_OUT_EXPO }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-mono font-bold tracking-tight leading-none text-white text-2xl">
          <AnimatedNumber value={pct} format="percent" decimals={1} duration={850} />
        </span>
        <span className="text-[11px] mt-1 font-medium text-cyan-200/80">
          Occupancy
        </span>
      </div>
    </div>
  );
}

/**
 * Compact radial progress ring for Rent Collection Rate.
 */
export function MiniRingProgress({
  percent,
  size = 46,
  stroke = 4.5,
  color = '#22D3EE',
  track = 'rgba(148, 163, 184, 0.16)',
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const length = (clamped / 100) * circumference;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0 drop-shadow-[0_0_8px_rgba(34,211,238,0.28)]">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${circumference}` }}
        animate={{ strokeDasharray: `${length} ${circumference}` }}
        transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
      />
    </svg>
  );
}
