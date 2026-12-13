// 하루 마무리 · 리워드 포인트 — **로그인 후 화면 전용** 문구(85-login §11). 포인트 표기는 「SVX」(00-decisions L3).
// 원본은 앱 문구다(record_screens.dart · settle_review_sheet.dart · day_detail_screen.dart · home_copy.dart · wallet_screen.dart · reward_api.dart).
// 화면에 「정산」 · 「마감」을 쓰지 않는다 — 「하루 마무리」 · 「돌아보기」 · 「연속 달성」(대표 2026-12-01).
// 이 파일은 출시 검사(50-acceptance §SVX)의 예외 목록에 있다. 소개 사이트 · 체험판 문구는 여기에 두지 않는다
// 보상 단가 · 월 한도 숫자는 문구에 적지 않는다(copy-wording 「숫자 비노출」) — 앱의 「(3,000 SVX)」 · 「70 SVX였어요」는 뺐다. 화면의 숫자는 서버가 준 값뿐이다
import type { LedgerState, LedgerTitle, SettleResultView } from "@/application/settle/SettleServices";
import type { SettleOutcome } from "@/domain/settle/SettleOutcome";

export const settleContent = {
  calendar: {
    legend: "도장이 찍힌 날은 마무리한 날이에요 · ★ 는 완벽한 주",
    settled: "마무리 완료",
    open: "마무리 전",
    noRecords: "기록 없음",
    perfectWeek: "완벽한 주",
    review: "하루 돌아보기",
    noSpend: "무기록으로 마무리",
    noSpendBeforeGate: "{time}부터 무기록으로 마무리",
    beforeGate: "하루 마무리는 {time}부터 할 수 있어요. 그때 하루를 돌아보고 마무리하면 SVX가 적립돼요.",
  },

  review: {
    titleToday: "오늘 하루 돌아보기",
    titleFor: "{M}월 {D}일 돌아보기",
    close: "닫기",
    income: "수입",
    expense: "지출",
    emptyToday: "오늘은 기록이 없어요",
    emptyPast: "이 날은 기록이 없어요",
    reasons: "왜 썼나요",
    feelings: "그때 기분",
    feelingsEmpty: "이 날은 기분을 남기지 않았어요. 기록을 눌러 지금이라도 남길 수 있어요.",
    payments: "무엇으로 냈나",
    paymentNone: "결제수단 없음",
    records: "기록 {n}건",
    recordsHint: "누르면 고칠 수 있어요",
    tally: "{name} {n}건 · {amount}원",
  },

  button: {
    settle: "마무리하기",
    expected: "예상 +{n} SVX",
    weekBonus: "마무리하고 완벽한 주 받기",
    noReward: "마무리하기 · 보상 없음",
    busy: "마무리하는 중",
  },

  /** 보상이 0 인 이유 — 버튼 아래 한 줄 */
  noRewardReason: {
    tooLate: "4일이 지난 기록이라 보상은 없어요",
    capped: "이번 달 적립 한도에 도달했어요",
    alreadyRewarded: "이미 보상을 받은 날이에요",
    noSpendNoReward: "이번 달 무기록 보상 횟수를 다 썼어요",
    noSpendLate: "지난 날의 무기록 마무리는 보상이 없어요",
    onlyRepayment: "상환만 있는 날은 보상이 없어요",
    importOnly: "가져온 기록만 있는 날은 보상이 없어요",
  } as Partial<Record<SettleOutcome, string>>,

  /** 보상이 붙은 마무리 — 가운데 창 */
  result: {
    weekBonus: "완벽한 주를 완성했어요",
    late: "지난 날 마무리 완료",
    noSpend: "무기록 마무리 완료",
    today: "오늘 마무리 완료",
    amount: "+{n}",
    unit: "SVX",
    breakdown: "마무리 {daily} + 완벽한 주 {week}",
    streak: "연속 달성",
    streakValue: "{n}일",
    week: "이번 주",
    weekValue: "{n}/7일",
    weekDone: "완성",
    ok: "확인",
  },

  /** 보상이 없는 마무리 — 짧은 알림. {n} 적립 · {streak} 「 · 연속 N일」(모르면 빈칸) · {bonus} 「 · 완벽한 주 보너스 +N SVX」 */
  toast: {
    today: "오늘 마무리 완료 · +{n} SVX 적립{streak}{bonus}",
    noSpendRewarded: "무기록 마무리 완료 · +{n} SVX 적립{streak}{bonus}",
    late: "지난 날 마무리 완료 · +{n} SVX (당일의 절반)",
    noSpendNoReward: "무기록 마무리 완료 · 이번 달 무기록 보상 한도를 넘어 보상은 없어요",
    noSpendLate: "무기록 마무리 완료 · 지난 날이라 보상은 없어요",
    tooLate: "마무리 완료 · 4일 이상 지나 이번 건은 보상이 없어요",
    alreadyRewarded: "이미 마무리한 날이에요",
    capped: "마무리 완료 · 이번 달 적립 한도에 도달했어요",
    cappedPartial: "마무리 완료 · +{n} SVX 적립 · 이번 달 한도까지 남은 만큼만 들어갔어요",
    onlyRepayment: "마무리 완료 · 상환은 이미 쓴 돈을 갚은 것이라 보상은 없어요",
    importOnly: "마무리 완료 · 가져온 기록만 있는 날이라 보상은 없어요",
    streak: " · 연속 {n}일",
    bonus: " · 완벽한 주 보너스 +{n} SVX",
  } as Record<SettleOutcome | "streak" | "bonus", string>,

  errors: {
    failed: "마무리하지 못했어요. 잠시 후 다시 시도해주세요",
    notOpen: "지금은 이 날을 마무리할 수 없어요",
  },

  home: {
    settled: "오늘 마무리 완료",
    due: "오늘 마무리 전",
    recording: "오늘 기록 중",
    empty: "오늘 기록 전",
    cta: "마무리하러 가기",
    next: "내일 마무리는 {time}부터예요",
    streak: "{n}일 연속 달성 중",
    streakStart: "오늘 마무리하면 연속 1일째예요",
    emptyDue: "기록이 없는 날도 마무리할 수 있어요",
  },

  points: {
    nav: "포인트",
    title: "리워드 포인트",
    total: "내 리워드 포인트",
    available: "사용 가능",
    pending: "대기 중",
    held: "확인 중 {n} SVX · 확인이 끝날 때까지 잔액에 포함되지 않아요",
    monthTitle: "이번 달 한도",
    monthLabel: "마무리 보상",
    ledgerTitle: "최근 내역",
    empty: "아직 적립 내역이 없어요",
    failed: "내역을 불러오지 못했어요",
    titles: {
      daily: "하루 마무리",
      late: "지난 날 마무리",
      noSpend: "무기록 마무리",
      weekBonus: "완벽한 주 보너스",
      ad: "광고 보너스",
      earn: "포인트 적립",
      reversal: "적립 취소",
      adjust: "포인트 조정",
      expire: "포인트 소멸",
      spend: "포인트 사용",
    } as Record<LedgerTitle, string>,
    states: { confirmed: "확정", pending: "대기 중", held: "확인 중", voided: "무효", clawedBack: "회수" } as Record<LedgerState, string>,
  },
};

const fill = (text: string, values: Record<string, string | number>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
const won = (n: number): string => n.toLocaleString("ko-KR");

/** 보상이 없는(또는 창을 띄우지 않는) 마무리의 한 줄 — 앱 `_settleMessage` 와 같다. 연속 일수를 모르면 그 구절을 뺀다 */
export function settleToastText(r: SettleResultView): string {
  const t = settleContent.toast;
  const streak = r.progress ? fill(t.streak, { n: r.progress.streak }) : "";
  const bonus = r.weekBonus > 0 ? fill(t.bonus, { n: won(r.weekBonus) }) : "";
  return fill(t[r.outcome], { n: won(r.dailyPoints), streak, bonus });
}

/** 보상 창의 제목 */
export function settleResultTitle(r: SettleResultView): string {
  const t = settleContent.result;
  if (r.weekBonus > 0) return t.weekBonus;
  if (r.outcome === "late") return t.late;
  return r.outcome === "noSpendRewarded" ? t.noSpend : t.today;
}

export { fill as settleFill, won as settleWon };
