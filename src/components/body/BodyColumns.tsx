"use client";

import { PHASE_COPY, type BodyPhase } from "@/lib/body/phase";
import { COLUMN_SOURCES, columnsFor } from "@/data/bodyColumns";
import { playSfx } from "@/lib/sound/sfx";

/** 몸 이야기 — the columns for the phase being shown (today's, or the one tapped on the 주기 바). */
export function BodyColumns({ phase }: { phase: BodyPhase }) {
  const list = columnsFor(phase);
  if (!list.length) return null;
  return (
    <section className="rounded-[24px] bg-white/80 px-3 py-3" aria-label="몸 이야기">
      <p className="px-1 text-[12px] font-bold text-[#b9727b]">몸 이야기 · {PHASE_COPY[phase].name}</p>
      <div className="mt-2 flex flex-col gap-2">
        {list.map((c) => (
          <details key={c.id} className="group rounded-[18px] bg-cream-50 px-3 py-2.5" onToggle={(e) => e.currentTarget.open && playSfx("tap")}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block break-keep text-[14px] font-bold leading-snug text-ink-700">{c.title}</span>
                <span className="mt-0.5 block break-keep text-[12px] leading-snug text-ink-500">{c.summary}</span>
              </span>
              <span className="mt-0.5 shrink-0 text-[12px] text-ink-500 transition-transform group-open:rotate-90" aria-hidden>
                ›
              </span>
            </summary>
            <div className="mt-2 flex flex-col gap-1.5">
              {c.body.map((p, i) => (
                <p key={i} className="break-keep text-[13px] leading-relaxed text-ink-700">
                  {p}
                </p>
              ))}
              <p className="mt-1 break-keep rounded-2xl bg-sage-50 px-3 py-2 text-[12.5px] leading-snug text-sage-700">
                <b>오늘 해 볼 것</b> · {c.tryThis}
              </p>
              <div className="mt-1 border-t border-ink-500/10 pt-2">
                <p className="text-[10.5px] font-bold text-ink-500">출처 · 원문</p>
                <ul className="mt-1 flex flex-col gap-1">
                  {c.quotes.map((q, i) => {
                    const s = COLUMN_SOURCES[q.source];
                    return (
                      <li key={i} className="text-[10.5px] leading-snug text-ink-500">
                        “{q.text}” —{" "}
                        <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                          {s.org} · {s.title}
                        </a>{" "}
                        (검토일 {s.sourceReviewed})
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </details>
        ))}
      </div>
      <p className="mt-2 px-1 text-[10px] leading-snug text-ink-500">일반적인 건강 정보예요. 진단이나 치료를 대신하지 않아요. ⚠️ 전문가 검토 전</p>
    </section>
  );
}
