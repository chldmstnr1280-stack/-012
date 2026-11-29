"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toScreen, type WorldLayout } from "@/lib/game/world";
import { bodyToday, PHASE_COPY } from "@/lib/body/phase";
import { LUNA_COPY, LUNA_NO_DATA } from "@/lib/body/luna";
import { useAppData } from "@/lib/data-store";
import { useToday } from "@/lib/date";
import { playSfx } from "@/lib/sound/sfx";

/** where Luna sits (world px, bottom-centre): beside Selly's cushion, left of it */
export const LUNA_AT = { x: 418, y: 992 };
const LUNA_W = 138;

/**
 * 루나 — Selly's cycle friend in the greenhouse. She looks like today's phase,
 * bobs gently, and when tapped says one line with a way into 오늘 몸속에서는.
 */
export function Luna({ layout, disabled }: { layout: WorldLayout; disabled?: boolean }) {
  const reduce = useReducedMotion();
  const today = useToday();
  const data = useAppData();
  const body = useMemo(() => (today ? bodyToday(data.periodDays, today) : null), [data.periodDays, today]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 6000);
    return () => clearTimeout(t);
  }, [open]);
  if (!today) return null;

  const look = body ? LUNA_COPY[body.phase] : null;
  const img = look?.img ?? LUNA_NO_DATA.img;
  const line = look?.line ?? LUNA_NO_DATA.line;
  const p = toScreen(layout, LUNA_AT);
  const w = LUNA_W * layout.s;

  return (
    <div className="absolute" style={{ left: p.x - w / 2, top: p.y - w, width: w, height: w, zIndex: open ? 3200 : Math.round(LUNA_AT.y) }}>
      <motion.button
        type="button"
        aria-label={body ? `루나 · ${PHASE_COPY[body.phase].name}` : "루나"}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          playSfx("tap");
          setOpen((o) => !o);
        }}
        className="pointer-events-auto block h-full w-full disabled:pointer-events-none"
        animate={reduce ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        whileTap={reduce ? undefined : { scale: 0.94 }}
        style={{ originY: 1 }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={img}
            src={img}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(90,60,80,0.25)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.8 }}
          />
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="status"
            className="pointer-events-auto absolute bottom-[80%] left-1/2 w-[196px] -translate-x-[22%]"
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
          >
            {/* the whole bubble is the way in: 오늘 몸속에서는 (or the calendar before any record) */}
            <Link
              href={body ? "/body" : "/calendar"}
              onClick={() => playSfx("tap")}
              className="block rounded-[16px] bg-white px-3 py-1.5 text-left shadow-[0_6px_18px_-8px_rgba(80,50,90,0.45)] active:scale-[0.98]"
            >
              <span className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#9b7bb8]">
                <span>루나{body ? ` · ${PHASE_COPY[body.phase].name} · 추정` : ""}</span>
                <span className="shrink-0 text-[#7d5a9e]">{body ? "몸속 보기 ›" : "기록하기 ›"}</span>
              </span>
              <span className="mt-0.5 block break-keep text-[12px] leading-snug text-ink-700">{line}</span>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
