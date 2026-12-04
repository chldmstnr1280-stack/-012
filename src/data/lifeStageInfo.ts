import type { LateSource } from "./lateCycle";
import type { LifeStage } from "@/lib/pms/lifeStage";

/**
 * 나의 시기별 안내 — each point is a Korean rendering of the cited NHS page;
 * `quote` keeps the original wording. `app` points describe what the app does
 * (not health claims). Read 2026-12-04. ⚠️ 전문가 검토 전.
 */
export interface StageInfo {
  points: { text: string; app?: true }[];
  sources: { id: LateSource["id"]; quote: string }[];
}

export const STAGE_INFO: Partial<Record<LifeStage, StageInfo>> = {
  peri: {
    points: [
      { text: "완경 전환기의 첫 신호는 보통 생리 변화예요. 생리가 더 자주 또는 덜 자주 오고, 양이 많아지거나 적어질 수 있어요." },
      { text: "그래서 이 시기에는 앱의 생리 예측이 잘 맞지 않을 수 있어요.", app: true },
      { text: "이럴 땐 진료를 받아 보라고 안내해요: 아직 생리를 하는데 출혈 패턴이 바뀌어 전보다 더 많이 나올 때 · 가슴 두근거림 같은 증상이 있을 때 · 증상 때문에 어떤 방법이 있는지 알고 싶을 때." },
      { text: "45세 전에 생리가 규칙적으로 오지 않게 되는 것을 조기 완경이라고 해요. 완경 증상이 있는 것 같다면 진료를 받아 보세요." },
      { text: "완경 전환기에도 임신할 수 있어요. 마지막 생리 뒤로 50세 이상은 1년, 40~49세는 2년 동안 피임이 필요하다고 안내해요." },
    ],
    sources: [
      { id: "nhs-meno", quote: "One of the first signs of perimenopause is usually a change to your periods. They may happen more often or less often, and bleeding may get heavier or lighter. Eventually, you stop having periods altogether." },
      { id: "nhs-meno", quote: "Contact your GP if: you think you have symptoms of menopause or perimenopause and want to know what your options are · you have symptoms like a fast heartbeat (palpitations) · you still have periods but your bleeding pattern has changed and you're bleeding more, not less, than before · you have not had a period for 12 months or more, and you have any vaginal bleeding" },
      { id: "nhs-early", quote: "Early menopause is when you stop having regular periods before the age of 45. … See a GP if: you think you have menopause symptoms" },
      { id: "nhs-meno", quote: "It's possible to get pregnant during perimenopause. You still need contraception: for 1 year after your final period, if you're 50 or over; for 2 years after your final period, if you're aged 40 to 49 years old." },
    ],
  },
  post: {
    points: [
      { text: "완경은 생리가 12개월 동안 없었을 때를 말해요." },
      { text: "완경 이후 출혈은 한 번뿐이거나, 양이 아주 적거나(점 출혈, 분홍·갈색 분비물), 다른 증상이 없거나, 피인지 확실하지 않아도 진료를 받으라고 안내해요. 대개 심각하지 않지만 확인이 필요해요." },
      { text: "완경 이후로 알려 주시면 생리 예측·가임기·PMS 예상·‘생리 시작했어?’ 안내를 멈춰요. 출혈을 기록하면 진료 신호등이 산부인과 상담을 안내해요.", app: true },
    ],
    sources: [
      { id: "nhs-meno", quote: "Menopause is when you have not had a period for 12 months. After this it's called postmenopause." },
      { id: "nhs-meno", quote: "You have postmenopausal bleeding, even if: it's only happened once · there's only a small amount of blood, spotting, or pink or brown discharge · you do not have any other symptoms · you're not sure if it's blood … Postmenopausal bleeding is not usually serious but can be a sign of cancer." },
      { id: "nhs-pmb", quote: "See a GP if: you've noticed bleeding from your vagina after your menopause, even if it's only a small amount or it's only happened once" },
    ],
  },
};

/** shown right where bleeding is logged after "완경 이후예요" */
export const POST_BLEED_NOTE = "완경 이후 출혈은 양이 적거나 한 번뿐이어도 진료를 받아 보라고 안내해요. 대개 심각하지 않지만 확인이 필요해요.";
