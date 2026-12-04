"use client";

import { LATE_SOURCES } from "@/data/lateCycle";
import { STAGE_INFO } from "@/data/lifeStageInfo";
import { setCycleContext, useAppData, type CycleContext } from "@/lib/data-store";
import { useToday } from "@/lib/date";
import { LIFE_STAGES } from "@/lib/pms/lifeStage";

const OPTIONS: { value: NonNullable<CycleContext["hormonalContraception"]>; label: string }[] = [
  { value: "no", label: "아니요" },
  { value: "yes", label: "예" },
  { value: "unsure", label: "잘 모르겠어요" },
];

/** Optional context for reading cycles. Never required; can be cleared any time. */
export function CycleContextCard() {
  const { cycleContext } = useAppData();
  const today = useToday();
  const v = cycleContext?.hormonalContraception;
  const stage = cycleContext?.lifeStage;
  const info = stage ? STAGE_INFO[stage] : undefined;
  return (
    <section className="glass rounded-[26px] p-4" aria-label="주기 해석에 도움이 되는 정보">
      <h2 className="text-[15.5px] font-bold text-ink-700">주기 해석에 도움이 되는 정보</h2>
      <p className="mb-3 text-[12px] text-ink-500">선택 사항이에요. 언제든 비워둘 수 있어요.</p>

      <p className="mb-2 text-[13.5px] text-ink-700">지금 나의 시기는요?</p>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="나의 시기">
        {LIFE_STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={stage === s.id}
            onClick={() => setCycleContext(stage === s.id ? { lifeStage: undefined, lifeStageAt: undefined } : { lifeStage: s.id, lifeStageAt: today ?? undefined })}
            className={`flex min-h-12 flex-col items-center justify-center rounded-2xl px-2 py-1.5 text-center transition ${stage === s.id ? "bg-sage-500 text-white" : "bg-white/70 text-ink-500"}`}
          >
            <span className="text-[13px] font-bold">{s.label}</span>
            {s.hint && <span className={`text-[10.5px] ${stage === s.id ? "text-white/85" : "text-ink-300"}`}>{s.hint}</span>}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-ink-300">기록을 보고 앱이 시기를 짐작하지 않아요. 내가 알려 준 대로만 써요. 이 기기에만 저장돼요.</p>
      {info && (
        <div className="mt-2 rounded-2xl bg-white/75 px-3 py-2.5" aria-label="나의 시기 안내">
          <ul className="space-y-1.5">
            {info.points.map((p) => (
              <li key={p.text} className={`break-keep text-[12.5px] leading-relaxed ${p.app ? "text-ink-500" : "text-ink-700"}`}>
                · {p.text}
              </li>
            ))}
          </ul>
          <details className="mt-1.5 text-[10.5px] text-ink-300">
            <summary>출처 · ⚠️ 전문가 검토 전</summary>
            {info.sources.map((s) => (
              <p key={s.quote.slice(0, 24)} className="mt-1">
                {LATE_SOURCES[s.id].title} ({LATE_SOURCES[s.id].url}) — <i>{s.quote}</i>
              </p>
            ))}
          </details>
        </div>
      )}

      <p className="mb-2 mt-4 text-[13.5px] text-ink-700">호르몬 피임법(피임약, 호르몬 루프 등)을 사용하고 있나요?</p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="호르몬 피임법 사용">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={v === o.value}
            onClick={() => setCycleContext({ hormonalContraception: v === o.value ? undefined : o.value })}
            className={`h-10 rounded-full px-4 text-[13px] font-bold transition ${v === o.value ? "bg-sage-500 text-white" : "bg-white/70 text-ink-500"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {v === "yes" && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-500">호르몬 피임법을 쓰는 동안에는 출혈 패턴이 자연 주기와 다를 수 있어 예측이 맞지 않을 수 있어요.</p>
      )}
    </section>
  );
}
