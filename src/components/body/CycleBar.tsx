"use client";

import { motion, useReducedMotion } from "motion/react";
import { PHASE_COPY, phaseSpans, type BodyPhase, type BodyToday } from "@/lib/body/phase";
import { LUNA_COPY } from "@/lib/body/luna";
import { playSfx } from "@/lib/sound/sfx";

const TINT: Record<BodyPhase, { bg: string; on: string; text: string }> = {
  period: { bg: "#f6d3d8", on: "#e8a1ab", text: "#8c3a47" },
  follicular: { bg: "#dcefe0", on: "#a9d3b2", text: "#3f6e4a" },
  ovulation: { bg: "#fbe8c6", on: "#f2c77c", text: "#8a5d12" },
  luteal: { bg: "#e7def4", on: "#c3afe2", text: "#5e4687" },
  pms: { bg: "#f3dceb", on: "#dba6c8", text: "#7d3a66" },
};

/** the phase's name on its part of the bar, shorter when the part is narrow */
function short(p: BodyPhase, days: number) {
  const name = PHASE_COPY[p].name.replace(" 구간", "");
  if (days >= 5) return name;
  return p === "pms" ? "PMS" : name.replace(/기$/, "");
}

/**
 * 주기 바 — the whole cycle as one bar, each phase as wide as its days, with Luna
 * standing on today. Tap a part to look at that phase (same as the old step buttons).
 */
export interface MyPattern {
  /** symptoms usually start this many days before a period (the user's own records) */
  onset: number;
  /** where that came from, e.g. "지난 주기 기록" */
  source: string;
  /** symptoms that came with it, most common first */
  symptoms: string[];
}

export function CycleBar({ body, selected, onSelect, mine }: { body: BodyToday; selected: BodyPhase; onSelect: (p: BodyPhase) => void; mine?: MyPattern | null }) {
  const reduce = useReducedMotion();
  const len = body.cycleLength;
  const spans = phaseSpans(len);
  // Luna stands in the middle of today's day cell; past the end when the start is late
  const at = Math.min(body.day, len);
  const pct = ((at - 0.5) / len) * 100;

  return (
    <section className="rounded-[24px] bg-white/80 px-3 pb-2.5 pt-1" aria-label="주기 바">
      <div className="relative h-[46px]" aria-hidden>
        <motion.div
          className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
          initial={{ left: "0%", opacity: 0 }}
          animate={{ left: `${pct}%`, opacity: 1 }}
          transition={{ duration: reduce ? 0 : 0.9, ease: "easeOut" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LUNA_COPY[body.phase].img} alt="" className="h-9 w-9 object-contain" draggable={false} />
          <span className="-mt-0.5 h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-[#9b7bb8]" />
        </motion.div>
      </div>

      <div className="flex h-11 gap-[2px] overflow-hidden rounded-full" role="radiogroup" aria-label="주기 단계 미리 보기">
        {spans.map((s) => {
          const t = TINT[s.phase];
          const on = s.phase === selected;
          const isToday = s.phase === body.phase;
          const days = s.to - s.from + 1;
          return (
            <button
              key={s.phase}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${PHASE_COPY[s.phase].name}, ${s.from}~${s.to}일차${isToday ? ", 오늘" : ""}`}
              onClick={() => {
                playSfx("tap");
                onSelect(s.phase);
              }}
              style={{ flexGrow: days, flexBasis: 0, background: on ? t.on : t.bg, color: t.text }}
              className="flex min-w-0 items-center justify-center text-[10.5px] font-bold"
            >
              <span className="whitespace-nowrap">{short(s.phase, days)}</span>
            </button>
          );
        })}
      </div>

      <div className="relative mt-1 h-3.5 text-[10px] text-ink-500" aria-hidden>
        <span className="absolute left-0">1일</span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((body.ovulationDay - 0.5) / len) * 100}%` }}>
          배란 예상 {body.ovulationDay}일
        </span>
        <span className="absolute right-0">{len}일</span>
      </div>
      {/* 나의 패턴: the user's own pre-period window on the same scale */}
      {mine ? (
        <div className="mt-2" aria-label={`나의 패턴: 보통 생리 ${mine.onset}일 전부터 증상이 기록됐어요`}>
          <div className="relative h-5 rounded-full bg-[#f7f2f4]" aria-hidden>
            <div
              className="absolute inset-y-0 flex items-center justify-center rounded-full bg-[#e9b7c9] text-[10px] font-bold text-[#7d3a66]"
              style={{ left: `${(Math.max(0, len - mine.onset) / len) * 100}%`, right: 0 }}
            >
              <span className="whitespace-nowrap">나의 PMS</span>
            </div>
          </div>
          <p className="mt-1 break-keep text-[11.5px] leading-snug text-ink-700">
            <b className="text-[#7d3a66]">나의 패턴</b> · 보통 생리 <b>{mine.onset}일 전</b>부터 증상이 기록됐어요
            {mine.symptoms.length > 0 && ` (${mine.symptoms.slice(0, 3).join(", ")})`}
          </p>
          <p className="text-[10px] text-ink-500">{mine.source} 기준 · 이유가 아니라 기록된 때를 보여 줘요</p>
        </div>
      ) : (
        <p className="mt-2 rounded-2xl bg-[#f7f2f4] px-3 py-1.5 break-keep text-[11px] text-ink-500">
          생리 전 2주 동안 증상을 기록하면, 두 주기부터 <b className="text-[#7d3a66]">나의 PMS 구간</b>이 여기 함께 보여요.
        </p>
      )}

      <p className="mt-1 text-center text-[11px] text-ink-500">
        {body.late ? `예상 시작일이 지났어요 · 주기 ${body.day}일차` : `오늘은 ${len}일 중 ${body.day}일차예요`} · 칸을 누르면 그 시기를 볼 수 있어요
      </p>
    </section>
  );
}
