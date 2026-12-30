"use client";

import { motion, useReducedMotion } from "motion/react";
import type { TimeOfDay } from "@/lib/game/behaviorEngine";
import { toScreen, type WorldLayout } from "@/lib/game/world";
import { OBJECTS } from "@/data/greenhouseObjects";
import { GLASS_BOX, glassPath } from "./weather/geometry";

/**
 * 새해 온실 — painted in light over the existing artwork (no new bitmaps):
 *   SunriseWindow  the first sun of the year rising in the arch of the big window
 *   NewYearPage    a fresh "2027" page over the greenhouse calendar
 */

/** where the sun comes up (world px): low in the big window, just over the trees (clear of the cards on top) */
const SUN = { x: 560, from: 660, to: 520, r: 52 };

export function SunriseWindow({ layout: L, tod, onTap, disabled }: { layout: WorldLayout; tod: TimeOfDay; onTap?: () => void; disabled?: boolean }) {
  const reduce = useReducedMotion();
  const night = tod === "night";
  const b0 = toScreen(L, { x: GLASS_BOX.x0, y: GLASS_BOX.y0 });
  const b1 = toScreen(L, { x: GLASS_BOX.x1, y: GLASS_BOX.y1 });
  const top = toScreen(L, { x: SUN.x, y: SUN.to });
  const start = toScreen(L, { x: SUN.x, y: SUN.from });
  const r = SUN.r * L.s;
  // morning: just risen · day: a little higher · evening: low and golden · night: only the first light on the horizon
  const lift = tod === "morning" ? 0 : tod === "day" ? -40 * L.s : tod === "evening" ? 60 * L.s : 0;
  const cy = top.y + lift;
  return (
    <div className="pointer-events-none absolute inset-0" style={{ zIndex: 2 }} aria-hidden={!onTap}>
      <svg className="absolute inset-0" width={L.w} height={L.h}>
        <defs>
          <clipPath id="ny-glass">
            <path d={glassPath(L)} />
          </clipPath>
          <radialGradient id="ny-dawn">
            <stop offset="0" stopColor="#ffc9a0" stopOpacity={night ? 0.3 : 0.55} />
            <stop offset="0.6" stopColor="#ffd6bd" stopOpacity={night ? 0.12 : 0.25} />
            <stop offset="1" stopColor="#ffe2cf" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ny-sun">
            <stop offset="0" stopColor="#fffbe8" />
            <stop offset="0.55" stopColor="#ffe2a6" />
            <stop offset="1" stopColor="#ffbf7a" />
          </radialGradient>
          <radialGradient id="ny-halo">
            <stop offset="0" stopColor="#fff1cf" stopOpacity="0.95" />
            <stop offset="0.45" stopColor="#ffd8a8" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffc89a" stopOpacity="0" />
          </radialGradient>
          <filter id="ny-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={3 * L.s} />
          </filter>
        </defs>
        <g clipPath="url(#ny-glass)">
          {/* the sky warms from the horizon up */}
          <ellipse cx={top.x} cy={start.y} rx={(b1.x - b0.x) * 0.62} ry={(start.y - b0.y) * 0.75} fill="url(#ny-dawn)" />
          {!night && (
            <motion.g initial={reduce ? false : { y: start.y - top.y, opacity: 0.2 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 4, ease: "easeOut" }}>
              {/* rays */}
              <motion.g
                style={{ originX: `${top.x}px`, originY: `${cy}px` }}
                animate={reduce ? undefined : { rotate: 360 }}
                transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
                opacity={0.35}
              >
                {Array.from({ length: 12 }, (_, i) => {
                  const a = (i / 12) * Math.PI * 2;
                  const r1 = r * 1.5;
                  const r2 = r * (i % 2 ? 2.6 : 3.2);
                  return <line key={i} x1={top.x + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={top.x + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke="#fff0c8" strokeWidth={5 * L.s} strokeLinecap="round" />;
                })}
              </motion.g>
              <motion.circle cx={top.x} cy={cy} r={r * 3.4} fill="url(#ny-halo)" animate={reduce ? undefined : { opacity: [0.75, 1, 0.75] }} transition={{ duration: 5, repeat: Infinity }} />
              <circle cx={top.x} cy={cy} r={r} fill="url(#ny-sun)" filter="url(#ny-soft)" />
            </motion.g>
          )}
        </g>
      </svg>
      {onTap && !night && (
        <button
          type="button"
          aria-label="해돋이 창가"
          disabled={disabled}
          onClick={onTap}
          className="pointer-events-auto absolute rounded-full disabled:pointer-events-none"
          style={{ left: top.x - r * 1.6, top: cy - r * 1.6, width: r * 3.2, height: r * 3.2 }}
        />
      )}
    </div>
  );
}

const CAL = OBJECTS.find((o) => o.id === "calendar")!;

/** a "2027" page over the calendar's grid; taps go through to the calendar */
export function NewYearPage({ layout: L, year }: { layout: WorldLayout; year: number }) {
  const p = toScreen(L, CAL.anchor);
  const w = CAL.width * L.s;
  const h = w * CAL.aspect;
  return (
    <div className="pointer-events-none absolute" style={{ left: p.x - w / 2, top: p.y - h, width: w, height: h, zIndex: Math.round(CAL.anchor.y) + 1 }} aria-hidden>
      <div
        className="absolute flex flex-col items-center justify-center rounded-[10%] bg-[#fffaf1] shadow-[inset_0_0_0_1px_rgba(210,190,160,0.35)]"
        style={{ left: "16.5%", top: "44%", width: "63%", height: "45%" }}
      >
        <span className="font-bold leading-none text-[#d97a6c]" style={{ fontSize: w * 0.2 }}>
          {year}
        </span>
        <span className="mt-[6%] leading-none text-[#8b6f5a]" style={{ fontSize: w * 0.085 }}>
          🌅 1월 · 새해
        </span>
      </div>
    </div>
  );
}
