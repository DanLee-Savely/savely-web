// 하루 마무리 · SVX — 백엔드 /v1/settlements · /v1/points (로그인한 계정만, 85-login §11)

/** 마무리 전 예상(GET /v1/settlements/preview). 금액은 예상치다 — 서버가 보상 풀 사용률에 따라 줄일 수 있다 */
export type SettlePreview = { date: string; delayDays: number; dayType: string; settled: boolean; expectedReward: number; expectedWeekBonus: number; reasons: string[] };

/** 마무리 결과(POST /v1/settlements) */
export type SettleReceipt = { date: string; delayDays: number; dayType: string; reward: number; weekBonus: number; reasons: string[] };

/** 연속 달성(GET /v1/settlements/streak). daysToPerfectWeek 0 = 이번 주 완성 */
export type StreakSummary = { current: number; best: number; perfectWeekCount: number; daysToPerfectWeek: number };

/** 한 달의 마무리 표시. perfectWeekSundays 는 완벽한 주의 일요일 날짜(달력의 ★ 자리) */
export type MonthSettlements = { settled: string[]; perfectWeekSundays: string[] };

export type PointBalance = { total: number; available: number; pending: number; held: number; monthlyEarned: number; monthlyCap: number };

export type LedgerEntry = { id: string; entryType: string; sourceType: string; verifyState: string; amount: number; createdAt: string };

export interface SettlementGateway {
  preview(date: string): Promise<SettlePreview>;
  /** [key] 는 SettleKey. 같은 날짜 · 같은 번호면 서버가 처음 결과를 돌려준다 */
  settle(date: string, key: string): Promise<SettleReceipt>;
  streak(): Promise<StreakSummary>;
  month(from: string, to: string): Promise<MonthSettlements>;
  /** 마무리 시각(서버 사용자 설정) */
  gate(): Promise<{ hour: number; minute: number }>;
  balance(): Promise<PointBalance>;
  ledger(limit: number): Promise<LedgerEntry[]>;
}
