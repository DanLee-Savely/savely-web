import type { Clock } from "@/domain/record/Clock";
import { RecordDate } from "@/domain/record/RecordDate";
import { AccountRejectedError } from "@/domain/auth/errors";
import { SettleNotOpenError } from "@/domain/settle/errors";
import type { LedgerEntry, MonthSettlements, PointBalance, SettlementGateway, SettlePreview, StreakSummary } from "@/domain/settle/ports";
import { SettleGate } from "@/domain/settle/SettleGate";
import { SettleKey } from "@/domain/settle/SettleKey";
import { type SettleOutcome, settleOutcome } from "@/domain/settle/SettleOutcome";

// 하루 마무리 · SVX 유스케이스 (85-login §11). 금액은 서버 값을 그대로 쓰고 다시 계산하지 않는다

/** 달력에서 고른 날의 마무리 상태 */
export type SettleDayState =
  | { kind: "settled" }
  | { kind: "future" }
  /** 오늘인데 마무리 시각 전 */
  | { kind: "beforeGate"; gate: string }
  /** 서버가 받지 않는 날(가입 전 등) — 서버 문장 그대로 */
  | { kind: "blocked"; message: string }
  | { kind: "open"; preview: SettlePreview; outcome: SettleOutcome | null };

export type SettleCalendarView = { marks: MonthSettlements; day: SettleDayState };

/** 달력: 한 달의 마무리 표시 + 고른 날의 상태(열려 있으면 예상 보상까지) */
export class GetSettleCalendarService {
  constructor(
    private readonly gateway: SettlementGateway,
    private readonly clock: Clock,
  ) {}

  async execute(month: { start: string; days: number; key: string }, date: string): Promise<SettleCalendarView> {
    const [marks, gate] = await Promise.all([this.gateway.month(month.start, `${month.key}-${String(month.days).padStart(2, "0")}`), this.gate()]);
    if (marks.settled.includes(date)) return { marks, day: { kind: "settled" } };
    return { marks, day: await this.dayState(date, gate) };
  }

  private async dayState(date: string, gate: SettleGate): Promise<SettleDayState> {
    const today = RecordDate.today(this.clock);
    if (date > today) return { kind: "future" };
    if (!gate.opens(date, this.clock)) return { kind: "beforeGate", gate: gate.label };
    try {
      const preview = await this.gateway.preview(date);
      if (preview.settled) return { kind: "settled" };
      const reward = preview.expectedReward + preview.expectedWeekBonus;
      // 보상이 있으면 종류는 필요 없다 — 보상이 0 일 때 이유를 고르는 데만 쓴다
      const outcome = reward > 0 ? null : settleOutcome({ dayType: preview.dayType, delayDays: preview.delayDays, reward, alreadySettled: false, reasons: preview.reasons });
      return { kind: "open", preview, outcome };
    } catch (e) {
      if (e instanceof AccountRejectedError && e.status === 400) return { kind: "blocked", message: e.userMessage };
      throw e;
    }
  }

  private async gate(): Promise<SettleGate> {
    const { hour, minute } = await this.gateway.gate().catch(() => SettleGate.DEFAULT);
    return SettleGate.of(hour, minute);
  }
}

export type SettleResultView = {
  date: string;
  outcome: SettleOutcome;
  /** 이번에 받은 합계 = 마무리 + 완벽한 주 */
  total: number;
  dailyPoints: number;
  weekBonus: number;
  /** 못 읽었으면 null — 화면이 그 칸을 숨긴다(「연속 0일」이라 하지 않는다) */
  progress: { streak: number; weekDays: number } | null;
};

/** 하루 마무리. 중복 방지 번호는 기기와 날짜로 정해진다(앱과 같은 계산) — 다시 눌러도 처음 결과가 돌아온다 */
export class SettleDayService {
  constructor(
    private readonly gateway: SettlementGateway,
    private readonly clock: Clock,
  ) {}

  async execute(date: string, deviceId: string): Promise<SettleResultView> {
    const gate = await this.gateway.gate().catch(() => SettleGate.DEFAULT);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !SettleGate.of(gate.hour, gate.minute).opens(date, this.clock)) throw new SettleNotOpenError();
    const r = await this.gateway.settle(date, SettleKey.of(deviceId, date).toString());
    const total = r.reward + r.weekBonus;
    const outcome = settleOutcome({ dayType: r.dayType, delayDays: r.delayDays, reward: r.reward, alreadySettled: false, reasons: r.reasons });
    const streak = await this.gateway.streak().catch(() => null);
    return { date, outcome, total, dailyPoints: r.reward, weekBonus: r.weekBonus, progress: streak && { streak: streak.current, weekDays: 7 - streak.daysToPerfectWeek } };
  }
}

export type HomeSettleView = { todaySettled: boolean; gateOpen: boolean; gate: string; streak: StreakSummary | null };

/** 홈: 오늘 마무리했는가 · 마무리 시각 · 연속 달성 */
export class GetHomeSettleService {
  constructor(
    private readonly gateway: SettlementGateway,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<HomeSettleView> {
    const today = RecordDate.today(this.clock);
    const [marks, gate, streak] = await Promise.all([
      this.gateway.month(today, today),
      this.gateway.gate().catch(() => SettleGate.DEFAULT),
      this.gateway.streak().catch(() => null),
    ]);
    const g = SettleGate.of(gate.hour, gate.minute);
    return { todaySettled: marks.settled.includes(today), gateOpen: g.passed(this.clock), gate: g.label, streak };
  }
}

/** 내역 한 줄의 이름 — 앱 reward_api.dart `_ledgerTitle` 과 같다(화면 문구는 content 가 키로 고른다) */
export type LedgerTitle = "daily" | "late" | "noSpend" | "weekBonus" | "ad" | "earn" | "reversal" | "adjust" | "expire" | "spend";
export type LedgerState = "confirmed" | "pending" | "held" | "voided" | "clawedBack";
export type LedgerRow = { id: string; title: LedgerTitle; amount: number; createdAt: string; state: LedgerState; countsInBalance: boolean };
export type PointsView = { balance: PointBalance; ledger: LedgerRow[] | null };

const ENTRY_TITLES: Record<string, LedgerTitle> = { REVERSAL: "reversal", ADJUST: "adjust", EXPIRE: "expire", SPEND: "spend" };
const SOURCE_TITLES: Record<string, LedgerTitle> = { SETTLEMENT_DAILY: "daily", SETTLEMENT_LATE: "late", SETTLEMENT_NO_SPEND: "noSpend", WEEKLY_BONUS: "weekBonus", AD_REWARD: "ad" };
// 모르는 상태는 「확인 중」 — 확정이라고 잘못 말하는 것보다 낫다(앱과 같다)
const STATES: Record<string, LedgerState> = { CONFIRMED: "confirmed", PENDING: "pending", VOIDED: "voided", CLAWED_BACK: "clawedBack" };

/** 리워드 포인트: 잔액 + 최근 내역 50건. 내역을 못 읽어도 잔액은 보여 준다(ledger null) */
export class GetPointsService {
  constructor(private readonly gateway: SettlementGateway) {}

  async execute(): Promise<PointsView> {
    const [balance, ledger] = await Promise.all([this.gateway.balance(), this.gateway.ledger(50).catch(() => null)]);
    return { balance, ledger: ledger && ledger.map(GetPointsService.row) };
  }

  private static row(e: LedgerEntry): LedgerRow {
    const state = STATES[e.verifyState] ?? "held";
    return { id: e.id, title: ENTRY_TITLES[e.entryType] ?? SOURCE_TITLES[e.sourceType] ?? "earn", amount: e.amount, createdAt: e.createdAt, state, countsInBalance: state === "confirmed" || state === "pending" };
  }
}
