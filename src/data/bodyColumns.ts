import type { BodyPhase } from "@/lib/body/phase";

/**
 * 몸 이야기 — short science columns on hormones and the cycle, two per phase,
 * shown under the 주기 바. Every claim rests on a quoted line from the source
 * (kept verbatim in English below its Korean summary). General information
 * only: no diagnosis, no treatment advice.
 * ⚠️ 전문가 검토 전 (not yet reviewed by a Korean clinician). Two NHS pages are
 * past their own "next review" date (marked below); re-check before launch.
 */
export type ColumnSourceId = "nhs-fertility" | "nhs-periods" | "nhs-pain" | "nhs-pms";

export interface ColumnSource {
  id: ColumnSourceId;
  org: string;
  title: string;
  url: string;
  sourceReviewed: string;
  accessed: string;
}

export const COLUMN_SOURCES: Record<ColumnSourceId, ColumnSource> = {
  "nhs-fertility": { id: "nhs-fertility", org: "NHS (영국 국민보건서비스)", title: "Periods and fertility in the menstrual cycle", url: "https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/", sourceReviewed: "2023-01-05 (다음 검토 예정일 2026-01-05 지남 — 재확인 필요)", accessed: "2026-12-15" },
  "nhs-periods": { id: "nhs-periods", org: "NHS", title: "Periods", url: "https://www.nhs.uk/conditions/periods/", sourceReviewed: "2023-01-05 (다음 검토 예정일 2026-01-05 지남 — 재확인 필요)", accessed: "2026-12-15" },
  "nhs-pain": { id: "nhs-pain", org: "NHS", title: "Period pain", url: "https://www.nhs.uk/symptoms/period-pain/", sourceReviewed: "2026-03-18 (다음 검토 2029-03-18)", accessed: "2026-12-15" },
  "nhs-pms": { id: "nhs-pms", org: "NHS", title: "PMS (premenstrual syndrome)", url: "https://www.nhs.uk/conditions/pre-menstrual-syndrome/", sourceReviewed: "2024-06-18 (다음 검토 2027-06-18)", accessed: "2026-12-15" },
};

export interface BodyColumn {
  id: string;
  phase: BodyPhase;
  title: string;
  /** one line under the title */
  summary: string;
  /** a few short paragraphs */
  body: string[];
  /** one small thing to try — about the app or self-observation, never treatment */
  tryThis: string;
  quotes: { source: ColumnSourceId; text: string }[];
}

export const BODY_COLUMNS: BodyColumn[] = [
  {
    id: "period-pain",
    phase: "period",
    title: "생리통은 왜 생길까?",
    summary: "생리 중에는 자궁이 조여지면서 통증이 생길 수 있어요.",
    body: [
      "생리 기간에는 자궁이 조여져요. 생리통은 이때 생겨요.",
    ],
    tryThis: "오늘 통증과 먹은 진통제를 기록해 두세요. 약을 먹어도 나아지지 않는 생리가 반복되면 진료 신호등이 알려 줘요.",
    quotes: [{ source: "nhs-pain", text: "Period pain happens when your womb tightens during your period." }],
  },
  {
    id: "period-length",
    phase: "period",
    title: "생리 기간과 양, 어느 정도가 보통일까?",
    summary: "보통 2~7일, 대개 5일쯤 이어져요.",
    body: [
      "생리는 2~7일 정도 이어지고, 대개 5일쯤이에요.",
      "한 번의 생리 동안 나오는 피는 약 20~90ml로, 큰 숟가락 1~5개 정도예요.",
    ],
    tryThis: "생리 양을 '적음·보통·많음'으로 기록해 두면, 나에게 보통인 양이 어느 정도인지 알 수 있어요.",
    quotes: [
      { source: "nhs-periods", text: "Your period can last between 2 and 7 days, but it will usually last for about 5 days." },
      { source: "nhs-fertility", text: "women lose about 20 to 90ml (about 1 to 5 tablespoons) of blood in a period." },
    ],
  },
  {
    id: "follicular-oestrogen",
    phase: "follicular",
    title: "에스트로겐이 오르는 시간",
    summary: "에스트로겐이 오르면 난자가 자라고, 자궁내막이 두꺼워지기 시작해요.",
    body: [
      "월경주기는 호르몬이 이끌어요. 그중 하나가 에스트로겐이에요.",
      "에스트로겐 수치가 오르면 난소에서 난자가 자라 배출되고(배란), 자궁내막도 두꺼워지기 시작해요.",
    ],
    tryThis: "주기 바에서 '배란' 칸을 눌러, 이 변화가 어디로 이어지는지 살펴보세요.",
    quotes: [
      { source: "nhs-fertility", text: "The menstrual cycle is controlled by hormones." },
      { source: "nhs-fertility", text: "rising levels of the hormone oestrogen cause the ovary to develop and release an egg (ovulation)." },
      { source: "nhs-fertility", text: "The womb lining also starts to thicken." },
    ],
  },
  {
    id: "follicular-length",
    phase: "follicular",
    title: "주기 길이는 사람마다 달라요",
    summary: "보통 28일쯤이지만, 21~35일 사이라면 흔한 범위예요.",
    body: [
      "월경주기는 많은 사람에게 28일쯤이지만, 21일부터 35일까지 다양해요.",
      "주기가 길거나 짧으면 단계마다 머무는 날 수도 달라져요. 그래서 주기 바는 내 평균 주기로 그려져요.",
    ],
    tryThis: "주기 바 아래의 '평균 주기 N일 기준'을 확인해 보세요. 생리 시작일을 꾸준히 기록할수록 내 주기에 맞춰져요.",
    quotes: [
      { source: "nhs-periods", text: "For most women this happens around every 28 days" },
      { source: "nhs-fertility", text: "Regular cycles that are longer or shorter than this, from 21 to 35 days, are normal." },
    ],
  },
  {
    id: "ovulation-when",
    phase: "ovulation",
    title: "배란은 언제 일어날까?",
    summary: "대개 다음 생리 시작 10~16일 전쯤이에요.",
    body: [
      "배란은 난소에서 난자가 나오는 때예요. 많은 사람에게 다음 생리 시작 약 10~16일 전에 일어나요.",
      "이 앱은 '평균 주기 − 14일'로 배란 시기를 추정해요. 날짜로 계산한 추정이라 실제와 다를 수 있고, 피임에 쓸 수 없어요.",
    ],
    tryThis: "주기 바의 '배란 예상 N일'이 내 주기에서 어디쯤인지 확인해 보세요.",
    quotes: [{ source: "nhs-fertility", text: "in most women it happens around 10 to 16 days before the next period." }],
  },
  {
    id: "ovulation-signs",
    phase: "ovulation",
    title: "배란 즈음, 몸이 보내는 신호",
    summary: "냉이 묽어지고 날달걀 흰자처럼 늘어날 수 있어요.",
    body: [
      "배란 무렵에는 질 분비물(냉)이 묽어지고, 날달걀 흰자처럼 미끈하게 늘어나기도 해요.",
      "이런 변화를 알아 두면 내 몸이 지금 어느 단계인지 짐작하는 데 도움이 될 수 있어요.",
    ],
    tryThis: "오늘 메모에 몸의 변화를 짧게 적어 두면, 다음 주기에 비교해 볼 수 있어요.",
    quotes: [{ source: "nhs-fertility", text: "Around the time of ovulation, they become thinner and stretchy, a bit like raw egg white." }],
  },
  {
    id: "luteal-progesterone",
    phase: "luteal",
    title: "프로게스테론이 하는 일",
    summary: "주기 후반에는 프로게스테론이 자궁을 준비시켜요.",
    body: [
      "배란 뒤 난자는 나팔관을 따라 이동해요.",
      "주기 후반에는 프로게스테론이라는 호르몬이 자궁이 수정란을 맞을 수 있도록 준비시켜요.",
    ],
    tryThis: "주기 바에서 '황체기'부터 'PMS'까지 이어지는 길이를 보면, 다음 생리까지 남은 시간을 가늠할 수 있어요.",
    quotes: [
      { source: "nhs-fertility", text: "The egg travels down the fallopian tubes." },
      { source: "nhs-fertility", text: "In the second half of the cycle, the hormone progesterone helps the womb to prepare for implantation of a developing embryo." },
    ],
  },
  {
    id: "luteal-fall",
    phase: "luteal",
    title: "호르몬이 내려가면 생리가 시작돼요",
    summary: "임신이 되지 않으면 에스트로겐과 프로게스테론이 내려가요.",
    body: [
      "임신이 되지 않으면 에스트로겐과 프로게스테론 수치가 떨어져요.",
      "그러면 두꺼워졌던 자궁내막이 떨어져 나와 몸 밖으로 나오는데, 이것이 생리예요. 그리고 새 주기가 시작돼요.",
    ],
    tryThis: "생리가 시작되면 첫날을 기록해 주세요. 주기 바와 루나가 새 주기로 넘어가요.",
    quotes: [
      { source: "nhs-fertility", text: "If pregnancy does not occur, levels of oestrogen and progesterone fall." },
      { source: "nhs-fertility", text: "The womb lining comes away and leaves the body as a period (the menstrual flow)." },
    ],
  },
  {
    id: "pms-why",
    phase: "pms",
    title: "PMS는 왜 생길까?",
    summary: "아직 다 밝혀지지 않았지만, 호르몬 변화와 관련 있을 수 있어요.",
    body: [
      "PMS가 왜 생기는지는 아직 완전히 밝혀지지 않았어요. 주기 동안의 호르몬 변화 때문일 수 있다고 알려져 있어요.",
      "생리 전 호르몬 변화는 몸과 마음 모두에 변화를 줄 수 있어요. 이런 증상은 대개 생리가 시작되면 나아지고, 며칠 뒤 사라져요.",
      "증상은 사람마다 다르고, 같은 사람도 달마다 다를 수 있어요.",
    ],
    tryThis: "주기 바 아래 '나의 패턴'에서 내 증상이 보통 언제 시작되는지 확인해 보세요.",
    quotes: [
      { source: "nhs-pms", text: "It's not fully understood why women get PMS (premenstrual syndrome)." },
      { source: "nhs-pms", text: "But it may be because of changes in their hormone levels during the menstrual cycle." },
      { source: "nhs-periods", text: "These symptoms usually improve when your period starts and disappear a few days afterwards." },
    ],
  },
  {
    id: "pms-care",
    phase: "pms",
    title: "PMS 기간을 조금 편하게 보내려면",
    summary: "규칙적인 운동, 균형 잡힌 식사, 충분한 잠, 그리고 증상 기록.",
    body: [
      "NHS는 PMS 증상을 다루는 방법으로 규칙적인 운동, 균형 잡힌 식사, 충분한 잠을 소개해요. 2~3시간마다 조금씩 나눠 먹는 게 편하다는 사람도 있어요.",
      "적어도 두 번의 주기 동안 증상을 기록해 두면, 진료를 받을 때 가져갈 수 있어요.",
    ],
    tryThis: "오늘 증상을 기록해 보세요. 두 주기가 모이면 리포트를 진료 때 보여 줄 수 있어요.",
    quotes: [
      { source: "nhs-pms", text: "exercise regularly" },
      { source: "nhs-pms", text: "eat a healthy, balanced diet – you may find eating frequent smaller meals every 2 to 3 hours better" },
      { source: "nhs-pms", text: "get plenty of sleep" },
      { source: "nhs-pms", text: "keep a diary of your symptoms for at least 2 menstrual cycles – you can take this to a GP appointment" },
    ],
  },
];

export const columnsFor = (phase: BodyPhase) => BODY_COLUMNS.filter((c) => c.phase === phase);
