"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toScreen, type WorldLayout } from "@/lib/game/world";
import { PHASE_COPY, nextPhaseLine } from "@/lib/body/phase";
import { LUNA_COPY, LUNA_NO_DATA, LUNA_POST } from "@/lib/body/luna";
import { LUNA_AT, onLunaCue, type LunaCue } from "@/lib/body/lunaPlay";
import { useAppData } from "@/lib/data-store";
import { useToday } from "@/lib/date";
import { playSfx } from "@/lib/sound/sfx";
import { bodyTodayFor, isPost } from "@/lib/pms/lifeStage";

const LUNA_W = 138;

/**
 * 루나 — Selly's cycle friend in the greenhouse. She looks like today's phase and
 * bobs gently. Tap: one line, "셀리랑 놀기", and a way into 오늘 몸속에서는.
 * When Selly comes to play, Luna answers her (a cue from Selly's brain) and
 * hops along or leans in close.
 */
export function Luna({ layout, disabled, hidden, onPlay }: { layout: WorldLayout; disabled?: boolean; hidden?: boolean; onPlay?: () => void }) {
  const reduce = useReducedMotion();
  const today = useToday();
  const data = useAppData();
  const body = useMemo(() => (today ? bodyTodayFor(data, today) : null), [data, today]);
  const [open, setOpen] = useState(false);
  const [cue, setCue] = useState<(LunaCue & { id: number }) | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 6000);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(
    () =>
      onLunaCue((c) => {
        setOpen(false);
        setCue({ ...c, id: Date.now() });
      }),
    [],
  );
  useEffect(() => {
    if (!cue) return;
    const t = setTimeout(() => setCue(null), cue.ms);
    return () => clearTimeout(t);
  }, [cue]);

  if (!today) return null;

  const look = body ? LUNA_COPY[body.phase] : null;
  const post = isPost(data);
  const rest = post ? LUNA_POST : LUNA_NO_DATA;
  const img = look?.img ?? rest.img;
  const line = look?.line ?? rest.line;
  const p = toScreen(layout, LUNA_AT);
  const w = LUNA_W * layout.s;
  const raised = open || !!cue;

  // idle: a gentle bob · playing: hop with Selly · resting: lean toward her
  const anim = reduce
    ? undefined
    : cue?.anim === "hop"
      ? { y: [0, -16, 0, -16, 0, -12, 0], rotate: 0 }
      : cue?.anim === "rest"
        ? { y: 0, rotate: 7 }
        : { y: [0, -3, 0], rotate: 0 };
  const animT = cue?.anim === "hop" ? { duration: 2.6, ease: "easeOut" as const } : cue?.anim === "rest" ? { duration: 0.9 } : { duration: 3.4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          key="luna"
          className="absolute"
          style={{ left: p.x - w / 2, top: p.y - w, width: w, height: w, zIndex: raised ? 3200 : Math.round(LUNA_AT.y) }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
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
            animate={anim}
            transition={animT}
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
            {/* hearts while they play */}
            {cue && !reduce && (
              <span key={cue.id} className="pointer-events-none absolute inset-x-0 top-0" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="absolute text-[15px] text-[#e58fa6]"
                    style={{ left: `${30 + i * 22}%` }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: [0, 1, 0], y: -26 }}
                    transition={{ duration: 1.6, delay: 0.3 + i * 0.35, repeat: 1 }}
                  >
                    ♡
                  </motion.span>
                ))}
              </span>
            )}
          </motion.button>

          <AnimatePresence>
            {cue ? (
              <motion.p
                key={`cue-${cue.id}`}
                role="status"
                className="pointer-events-none absolute bottom-[84%] left-1/2 w-max max-w-[170px] -translate-x-[40%] break-keep rounded-[16px] bg-white px-3 py-1.5 text-[12px] leading-snug text-ink-700 shadow-[0_6px_18px_-8px_rgba(80,50,90,0.45)]"
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: reduce ? 0 : 0.25 }}
              >
                <span className="mr-1 text-[10.5px] font-bold text-[#9b7bb8]">루나</span>
                {cue.say}
              </motion.p>
            ) : (
              open && (
                <motion.div
                  key="bubble"
                  role="status"
                  className="pointer-events-auto absolute bottom-[80%] left-1/2 w-[200px] -translate-x-[22%] rounded-[16px] bg-white px-3 py-1.5 text-left shadow-[0_6px_18px_-8px_rgba(80,50,90,0.45)]"
                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: reduce ? 0 : 0.25 }}
                >
                  <span className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#9b7bb8]">
                    <span>루나{body ? ` · ${PHASE_COPY[body.phase].name} · 추정` : ""}</span>
                    {!post && (
                      <Link href={body ? "/body" : "/calendar"} onClick={() => playSfx("tap")} className="shrink-0 py-1 text-[#7d5a9e]">
                        {body ? "몸속 보기 ›" : "기록하기 ›"}
                      </Link>
                    )}
                  </span>
                  <span className="block break-keep text-[12px] leading-snug text-ink-700">{line}</span>
                  {body && <span className="block text-[10.5px] text-ink-500">주기 {body.day}일차 · {nextPhaseLine(body)}</span>}
                  {onPlay && (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("tap");
                        setOpen(false);
                        onPlay();
                      }}
                      className="mt-1 rounded-full bg-[#f1e8f8] px-2.5 py-1 text-[11px] font-bold text-[#7d5a9e] active:scale-95"
                    >
                      셀리랑 놀기 ♡
                    </button>
                  )}
                </motion.div>
              )
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
