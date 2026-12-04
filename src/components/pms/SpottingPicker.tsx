"use client";

import { Check } from "lucide-react";
import type { DateKey } from "@/lib/date";
import type { Spotting } from "@/lib/data-store";
import { setSpotting } from "@/lib/today/quickRecord";
import { playSfx } from "@/lib/sound/sfx";

/**
 * 생리 아닌 출혈(점 출혈) — on a day that is not a period day. One tap marks it;
 * "관계 후였어요" is an optional second mark. Kept on this device and in the
 * backup file only. ⚠️ 전문가 검토 전.
 */
export function SpottingPicker({ date, value }: { date: DateKey; value?: Spotting }) {
  const on = !!value;
  const tap = () => playSfx("tap");
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => {
          tap();
          setSpotting(date, { on: !on });
        }}
        className={`flex min-h-10 items-center gap-2 rounded-2xl px-3 text-left text-[12.5px] ${on ? "bg-[#fbe3e6] font-bold text-[#8c3a47]" : "bg-white text-ink-500 shadow-[0_3px_10px_-7px_rgba(110,88,60,0.5)]"}`}
      >
        <Box on={on} />
        생리는 아닌데 피가 비쳤어요 (점 출혈)
      </button>
      {on && (
        <>
          <button
            type="button"
            aria-pressed={!!value?.afterSex}
            onClick={() => {
              tap();
              setSpotting(date, { afterSex: !value?.afterSex });
            }}
            className={`ml-5 flex min-h-9 items-center gap-2 rounded-2xl px-3 text-left text-[12px] ${value?.afterSex ? "bg-[#fbe3e6] font-bold text-[#8c3a47]" : "bg-white text-ink-500"}`}
          >
            <Box on={!!value?.afterSex} />
            관계 후였어요 (선택)
          </button>
          <p className="px-1 text-[10.5px] leading-relaxed text-ink-300">
            생리가 아닌 날의 출혈은 원인이 여러 가지이고 대개 심각하지 않지만, NHS는 확인을 받아 보라고 안내해요. 리포트의 진료 신호등에 반영돼요. 이 기기에만 저장돼요. ⚠️ 전문가 검토 전
          </p>
        </>
      )}
    </div>
  );
}

function Box({ on }: { on: boolean }) {
  return (
    <span className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${on ? "border-[#c9636f] bg-[#c9636f] text-white" : "border-[#d8cfc2]"}`} aria-hidden>
      {on && <Check size={11} strokeWidth={3} />}
    </span>
  );
}
