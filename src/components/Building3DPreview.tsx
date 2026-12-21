import { useMemo, useRef, type MouseEvent } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

interface Building3DPreviewProps {
  buildingCount: number;
  floorCount: number;
  occupiedBeds: number;
  reservedBeds: number;
  totalBeds: number;
}

/**
 * Interactive GPU-accelerated CSS 3D isometric miniature PG building.
 * Each lit window reflects live bed occupancy (emerald = occupied, amber = reserved, dim = vacant).
 * Uses zero WebGL so it renders smoothly at 60fps across all devices and browsers.
 */
export function Building3DPreview({
  buildingCount,
  floorCount,
  occupiedBeds,
  reservedBeds,
  totalBeds,
}: Building3DPreviewProps) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const rotY = useSpring(useTransform(rawX, [-0.5, 0.5], [-48, -14]), {
    stiffness: 180,
    damping: 20,
  });
  const rotX = useSpring(useTransform(rawY, [-0.5, 0.5], [30, 12]), {
    stiffness: 180,
    damping: 20,
  });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const floors = Math.max(3, Math.min(5, floorCount || 4));
  const width = 92;
  const depth = 68;
  const floorHeight = 22;
  const height = floors * floorHeight + 14;

  // Assign realistic occupancy window states across the front + side facades
  const windowStates = useMemo(() => {
    const slots = floors * 3 * 2;
    const safeTotal = Math.max(1, totalBeds);
    const occCount = totalBeds > 0 ? Math.round((occupiedBeds / safeTotal) * slots) : Math.round(slots * 0.65);
    const resCount = totalBeds > 0 ? Math.round((reservedBeds / safeTotal) * slots) : Math.round(slots * 0.12);
    const states: ('occ' | 'res' | 'vac')[] = [];
    for (let i = 0; i < slots; i++) {
      if (i < occCount) states.push('occ');
      else if (i < occCount + resCount) states.push('res');
      else states.push('vac');
    }
    // Deterministic subtle shuffle so windows look lived-in rather than top-heavy
    const mixed: ('occ' | 'res' | 'vac')[] = new Array(slots);
    for (let i = 0; i < slots; i++) {
      mixed[(i * 7 + 3) % slots] = states[i];
    }
    return mixed;
  }, [floors, occupiedBeds, reservedBeds, totalBeds]);

  const winColor = (st: 'occ' | 'res' | 'vac') => {
    if (st === 'occ') {
      return 'bg-gradient-to-br from-emerald-300 via-cyan-300 to-teal-400 shadow-[0_0_8px_rgba(34,211,238,0.65)]';
    }
    if (st === 'res') {
      return 'bg-gradient-to-br from-amber-200 to-amber-400 shadow-[0_0_7px_rgba(251,191,36,0.55)]';
    }
    return 'bg-slate-700/75 border border-slate-500/30';
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative flex flex-col items-center justify-center w-44 h-44 select-none shrink-0 cursor-grab active:cursor-grabbing"
      title="Move cursor to orbit 3D building view"
    >
      {/* Glowing floor aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 w-32 h-16 rounded-full bg-cyan-400/20 blur-2xl animate-pulse-glow"
      />

      <div
        className="relative flex items-center justify-center w-full h-36 animate-float-3d"
        style={{ perspective: 900 }}
      >
        <motion.div
          style={{
            width,
            height,
            rotateX: prefersReduced ? 22 : rotX,
            rotateY: prefersReduced ? -32 : rotY,
            transformStyle: 'preserve-3d',
          }}
          className="relative"
        >
          {/* Base ground shadow plate */}
          <div
            style={{
              width: width + 34,
              height: depth + 34,
              left: -17,
              top: height - (depth + 34) / 2,
              transform: `rotateX(90deg) translateZ(-2px)`,
            }}
            className="absolute rounded-xl bg-gradient-to-br from-cyan-400/25 via-indigo-500/15 to-transparent border border-cyan-300/30 shadow-[0_0_24px_rgba(34,211,238,0.25)]"
          />

          {/* Front facade */}
          <div
            style={{
              width,
              height,
              transform: `translateZ(${depth / 2}px)`,
            }}
            className="absolute inset-0 rounded-t-md bg-gradient-to-b from-[#172848] via-[#0F1C36] to-[#0B1427] border border-cyan-300/25 p-2 flex flex-col justify-between overflow-hidden"
          >
            {/* Cyan rooftop light bar */}
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400 shadow-[0_0_10px_#22D3EE]" />
            <div className="space-y-2 mt-1.5">
              {Array.from({ length: floors }).map((_, fi) => (
                <div key={fi} className="grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((ci) => {
                    const st = windowStates[fi * 3 + ci] || 'vac';
                    return (
                      <div
                        key={ci}
                        className={`h-3 rounded-[2px] transition-colors duration-300 ${winColor(st)}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            {/* Entry lobby glass */}
            <div className="mx-auto w-8 h-3 rounded-t-sm bg-cyan-300/40 border border-cyan-200/50 shadow-[0_0_10px_rgba(34,211,238,0.45)]" />
          </div>

          {/* Back facade */}
          <div
            style={{
              width,
              height,
              transform: `rotateY(180deg) translateZ(${depth / 2}px)`,
            }}
            className="absolute inset-0 rounded-t-md bg-[#0A1324] border border-slate-700/50"
          />

          {/* Right side facade */}
          <div
            style={{
              width: depth,
              height,
              left: (width - depth) / 2,
              transform: `rotateY(90deg) translateZ(${width / 2}px)`,
            }}
            className="absolute rounded-t-md bg-gradient-to-b from-[#11203B] via-[#0B152A] to-[#081020] border border-indigo-300/20 p-2 flex flex-col justify-between"
          >
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-cyan-400 to-violet-400 opacity-90" />
            <div className="space-y-2 mt-1.5">
              {Array.from({ length: floors }).map((_, fi) => (
                <div key={fi} className="grid grid-cols-2 gap-1.5">
                  {[0, 1].map((ci) => {
                    const st = windowStates[floors * 3 + fi * 2 + ci] || 'vac';
                    return (
                      <div
                        key={ci}
                        className={`h-3 rounded-[2px] ${winColor(st)}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="h-2" />
          </div>

          {/* Left side facade */}
          <div
            style={{
              width: depth,
              height,
              left: (width - depth) / 2,
              transform: `rotateY(-90deg) translateZ(${width / 2}px)`,
            }}
            className="absolute rounded-t-md bg-[#0B1529] border border-slate-700/40"
          />

          {/* Roof deck */}
          <div
            style={{
              width,
              height: depth,
              top: -depth / 2,
              transform: `rotateX(90deg) translateZ(0px)`,
            }}
            className="absolute rounded-md bg-gradient-to-br from-[#1C3258] via-[#122241] to-[#0E1A33] border border-cyan-300/35 flex items-center justify-center"
          >
            {/* Rooftop architectural unit */}
            <div className="w-8 h-6 rounded-sm bg-cyan-400/20 border border-cyan-300/45 shadow-[inset_0_0_8px_rgba(34,211,238,0.3)]" />
          </div>

          {/* Secondary smaller wing if multiple buildings */}
          {buildingCount > 1 && (
            <div
              style={{
                width: 34,
                height: Math.round(height * 0.62),
                left: width + 8,
                bottom: 0,
                transform: `translateZ(${depth / 2 - 14}px)`,
              }}
              className="absolute rounded-t-sm bg-gradient-to-b from-[#162746] to-[#0B1427] border border-violet-300/30 p-1 flex flex-col justify-start gap-1.5"
            >
              <div className="absolute top-0 inset-x-0 h-[2px] bg-violet-400 shadow-[0_0_8px_#A78BFA]" />
              {[0, 1, 2].map((r) => (
                <div key={r} className="grid grid-cols-2 gap-1 mt-0.5">
                  <div className="h-2 rounded-[1px] bg-violet-300/80 shadow-[0_0_5px_rgba(167,139,250,0.5)]" />
                  <div className="h-2 rounded-[1px] bg-cyan-300/75" />
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <span className="mt-1 text-[10px] font-mono uppercase tracking-[0.12em] text-cyan-300/85 text-center whitespace-nowrap">
        3D Live · {buildingCount} {buildingCount === 1 ? 'Block' : 'Blocks'}
      </span>
    </div>
  );
}
