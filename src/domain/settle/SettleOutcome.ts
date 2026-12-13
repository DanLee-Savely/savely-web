// 하루 마무리 결과의 종류 — 화면 문구를 고르는 데만 쓴다. 금액은 서버가 준 것을 그대로 보여 준다(다시 계산하지 않는다).
// 앱 reward_api.dart `_outcomeFrom` 과 같은 판정이다

export const SETTLE_OUTCOMES = [
  "today", // 오늘 마무리, 보상 있음
  "late", // 지난 날 마무리, 보상 있음(당일의 절반)
  "noSpendRewarded", // 기록 0건(화면 문구는 「무기록」 — 앱 2026-12-13. 이름은 서버 계약 no_spend 그대로), 보상 있음
  "noSpendNoReward", // 기록 0건, 이번 달 무기록 보상 횟수를 다 씀
  "noSpendLate", // 지난 날의 무기록 마무리 — 보상 없음
  "tooLate", // 4일 이상 지남 — 보상 없음
  "alreadyRewarded", // 이미 마무리한 날
  "capped", // 이번 달 적립 한도에 닿아 0
  "cappedPartial", // 한도까지 남은 만큼만
  "onlyRepayment", // 상환만 있는 날
  "importOnly", // 가져온 기록만 있는 날
] as const;
export type SettleOutcome = (typeof SETTLE_OUTCOMES)[number];

export type OutcomeInput = { dayType: string; delayDays: number; reward: number; alreadySettled: boolean; reasons: string[] };

export function settleOutcome({ dayType, delayDays, reward, alreadySettled, reasons }: OutcomeInput): SettleOutcome {
  if (alreadySettled) return "alreadyRewarded";
  // monthly_cap_reached_zero(한 푼도 못 받음)와 monthly_cap_capped(남은 만큼만)는 이름이 비슷하다 — 문구가 다르다
  if (reasons.includes("monthly_cap_reached_zero")) return "capped";
  if (reasons.includes("monthly_cap_capped")) return "cappedPartial";
  if (reasons.includes("no_spend_limit_reached")) return "noSpendNoReward";
  if (reasons.includes("no_spend_requires_same_day")) return "noSpendLate";
  if (dayType === "import_only") return "importOnly";
  if (dayType === "transfer_only") return "onlyRepayment";
  if (dayType === "no_spend") return reward > 0 ? "noSpendRewarded" : delayDays === 0 ? "noSpendNoReward" : "noSpendLate";
  if (reward === 0) return "tooLate";
  return delayDays === 0 ? "today" : "late";
}
