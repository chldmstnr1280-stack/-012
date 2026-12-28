"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { AppData } from "@/lib/data-store";
import type { DateKey } from "@/lib/date";
import { PATTERN_DAYS, SUMMARY_DAYS, patternLine, recordProgress } from "@/lib/retention";

/**
 * 기록이 쌓이면 — a light preview of what records turn into: a one-line pattern
 * and the 진료실 한 장 요약. With 0–2 days it shows a clearly marked example
 * instead of an empty space.
 */
export function RewardPreviewCard({ data, today }: { data: AppData; today: DateKey }) {
  const p = useMemo(() => recordProgress(data, today), [data, today]);

  if (p.stage === "seed")
    return (
      <section className="glass rounded-[24px] px-4 py-3.5" aria-label="기록이 쌓이면">
        <p className="text-[12px] font-bold text-sage-700">기록이 쌓이면 이렇게 보여요</p>
        <div className="mt-2 rounded-2xl border border-dashed border-[#d9cdb8] bg-white/70 px-3 py-2.5" aria-label="예시">
          <span className="rounded-full bg-[#f3ece0] px-2 py-0.5 text-[10px] font-bold text-ink-500">예시</span>
          <p className="mt-1.5 break-keep text-[12.5px] leading-snug text-ink-700">“최근 14일 중 9일 기록했어요. 가장 자주 기록된 건 ‘두통’(4일)이에요.”</p>
          <p className="mt-1 break-keep text-[11.5px] text-ink-500">📄 진료실·상담용 한 장 요약도 만들 수 있어요</p>
        </div>
        <p className="mt-2.5 break-keep text-[13px] font-bold text-ink-700">{PATTERN_DAYS}일만 톡톡 누르면 패턴이 보이기 시작해요</p>
        <Dots n={p.total} of={PATTERN_DAYS} />
        <Link href="/today" className="mt-2.5 inline-block rounded-full bg-sage-50 px-3.5 py-1.5 text-[12.5px] font-bold text-sage-700">
          30초 기록하기 ›
        </Link>
      </section>
    );

  return (
    <section className="glass rounded-[24px] px-4 py-3.5" aria-label="기록이 쌓이면">
      <p className="text-[12px] font-bold text-sage-700">내 기록 한 줄</p>
      <p className="mt-1 break-keep text-[13.5px] leading-snug text-ink-700">{patternLine(p)}</p>
      {p.stage === "growing" ? (
        <>
          <p className="mt-2 break-keep text-[12px] text-ink-500">
            최근 14일 중 {SUMMARY_DAYS}일이 모이면 <b className="text-ink-700">진료실 한 장 요약</b>을 만들 수 있어요 · {SUMMARY_DAYS - p.last14}일 남았어요
          </p>
          <Dots n={p.last14} of={SUMMARY_DAYS} />
          <Link href="/report/summary" className="mt-2 inline-block text-[12px] font-bold text-sage-700 underline underline-offset-2">
            지금 기록으로 미리 보기 ›
          </Link>
        </>
      ) : (
        <Link href="/report/summary" className="mt-2 inline-block rounded-full bg-sage-50 px-3.5 py-1.5 text-[12.5px] font-bold text-sage-700">
          📄 진료실 한 장 요약 보기 ›
        </Link>
      )}
      <p className="mt-1.5 text-[10.5px] text-ink-500">기록한 것만 세요. 기록 안 한 날은 빈칸일 뿐이에요.</p>
    </section>
  );
}

function Dots({ n, of }: { n: number; of: number }) {
  return (
    <div className="mt-1.5 flex gap-1.5" role="img" aria-label={`${of}일 중 ${Math.min(n, of)}일`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={`h-2 flex-1 rounded-full ${i < n ? "bg-sage-500" : "bg-[#ece3d3]"}`} />
      ))}
    </div>
  );
}
