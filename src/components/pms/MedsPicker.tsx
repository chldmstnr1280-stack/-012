"use client";

import { MED_DOSES, MED_KINDS, MED_RELIEF } from "@/data/pmsSymptoms";
import type { DateKey } from "@/lib/date";
import type { Meds } from "@/lib/data-store";
import { setMeds } from "@/lib/today/quickRecord";
import { playSfx } from "@/lib/sound/sfx";

const on = "bg-[#f3c6cd] text-[#8c3a47]";
const off = "bg-white text-ink-700 shadow-[0_3px_10px_-7px_rgba(110,88,60,0.5)]";

/**
 * 진통제 기록 — how many times today, what kind (optional), did it help (optional).
 * The user's own record only: the app never suggests a medicine or a dose.
 * "안 나아졌어요" shows the NHS "get seen soon" line. ⚠️ 전문가 검토 전.
 */
export function MedsPicker({ date, value }: { date: DateKey; value?: Meds }) {
  const tap = () => playSfx("tap");
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="진통제를 먹은 횟수">
        {MED_DOSES.map((d) => (
          <button key={d.id} type="button" role="radio" aria-checked={value?.doses === d.id} onClick={() => (tap(), setMeds(date, { doses: d.id }))} className={`h-10 rounded-2xl text-[13px] font-bold ${value?.doses === d.id ? on : off}`}>
            {d.label}
          </button>
        ))}
      </div>
      {value && (
        <>
          <p className="px-1 text-[11.5px] text-ink-500">어떤 약이었어요? (선택 · 여러 개 가능)</p>
          <div className="flex flex-wrap gap-1.5">
            {MED_KINDS.map((k) => {
              const sel = !!value.kinds?.includes(k.id);
              return (
                <button key={k.id} type="button" aria-pressed={sel} onClick={() => (tap(), setMeds(date, { kind: k.id }))} className={`min-h-9 rounded-full px-3 text-[12px] font-bold ${sel ? on : off}`}>
                  {k.label}
                </button>
              );
            })}
          </div>
          <p className="px-1 text-[11.5px] text-ink-500">먹고 나서 통증은요? (선택)</p>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="진통제 효과">
            {MED_RELIEF.map((r) => (
              <button key={r.id} type="button" role="radio" aria-checked={value.relief === r.id} onClick={() => (tap(), setMeds(date, { relief: r.id }))} className={`h-10 rounded-2xl text-[12.5px] font-bold ${value.relief === r.id ? on : off}`}>
                {r.label}
              </button>
            ))}
          </div>
          {value.relief === "no" && (
            <p role="note" className="break-keep rounded-2xl bg-[#fdecec] px-3 py-2 text-[12px] leading-relaxed text-[#8c3a47]">
              통증이 아주 심하거나 평소보다 심한데 진통제로도 나아지지 않으면, 되도록 빨리 진료를 받아 보세요.
            </p>
          )}
        </>
      )}
      <p className="px-1 text-[10.5px] leading-relaxed text-ink-300">같은 횟수를 한 번 더 누르면 지워져요. 앱은 약을 추천하지 않아요. 먹는 양과 간격은 약 설명서나 약사 안내를 따라 주세요. 이 기기에만 저장돼요. ⚠️ 전문가 검토 전</p>
    </div>
  );
}
