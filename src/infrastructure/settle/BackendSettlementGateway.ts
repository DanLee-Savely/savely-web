import type { LedgerEntry, MonthSettlements, PointBalance, SettlementGateway, SettlePreview, SettleReceipt, StreakSummary } from "@/domain/settle/ports";
import { IsoWeek } from "@/domain/settle/IsoWeek";
import type { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import { callAsAccount } from "@/infrastructure/record/backendErrors";

type Amount = string | number;
type PreviewWire = { settlement_date: string; delay_days: number; day_type: string; settled: boolean; expected_reward: Amount; expected_week_bonus: Amount; reason_codes?: string[] };
type ResultWire = { settlement_date: string; delay_days: number; day_type: string; reward: { applied_amount: Amount; reason_codes?: string[] }; week_bonus: { triggered: boolean; applied_amount: Amount } };
type StreakWire = { current_streak: number; best_streak: number; perfect_week_count: number; days_to_perfect_week: number };
type CalendarWire = { settlements: { settlement_date: string }[]; perfect_weeks: string[] };
type BalanceWire = { total: Amount; available: Amount; pending: Amount; held: Amount; monthly_earned: Amount; monthly_cap: Amount };
type LedgerWire = { id: Amount; entry_type: string; source_type: string; verify_state: string; amount: Amount; created_at: string };
type SettingsWire = { settle_reminder_hour: number; settle_reminder_minute: number };

/** 금액은 BigInt 라 문자열로 온다. 화면에 쓰는 범위(월 상한 수천)라 number 로 충분하다 */
const n = (v: Amount): number => Number(v);

// 하루 마무리 · SVX — 백엔드 /v1/settlements · /v1/points · /v1/users/me/settings (85-login §11). 한 요청마다 새로 만든다
export class BackendSettlementGateway implements SettlementGateway {
  constructor(
    private readonly api: BackendApiClient,
    private readonly accessToken: string,
  ) {}

  async preview(date: string): Promise<SettlePreview> {
    const w = await this.get<PreviewWire>(`/v1/settlements/preview?${new URLSearchParams({ date })}`);
    return { date: w.settlement_date, delayDays: w.delay_days, dayType: w.day_type, settled: w.settled, expectedReward: n(w.expected_reward), expectedWeekBonus: n(w.expected_week_bonus), reasons: w.reason_codes ?? [] };
  }

  async settle(date: string, key: string): Promise<SettleReceipt> {
    const w = await callAsAccount<ResultWire>(this.api, { method: "POST", path: "/v1/settlements", accessToken: this.accessToken, body: { settlement_date: date }, headers: { "idempotency-key": key } });
    return {
      date: w.settlement_date,
      delayDays: w.delay_days,
      dayType: w.day_type,
      reward: n(w.reward.applied_amount),
      weekBonus: w.week_bonus.triggered ? n(w.week_bonus.applied_amount) : 0,
      reasons: w.reward.reason_codes ?? [],
    };
  }

  async streak(): Promise<StreakSummary> {
    const w = await this.get<StreakWire>("/v1/settlements/streak");
    return { current: w.current_streak, best: w.best_streak, perfectWeekCount: w.perfect_week_count, daysToPerfectWeek: w.days_to_perfect_week };
  }

  async month(from: string, to: string): Promise<MonthSettlements> {
    const w = await this.get<CalendarWire>(`/v1/settlements?${new URLSearchParams({ from, to })}`);
    return { settled: w.settlements.map((s) => s.settlement_date), perfectWeekSundays: w.perfect_weeks.flatMap((k) => IsoWeek.sundayOf(k) ?? []) };
  }

  async gate(): Promise<{ hour: number; minute: number }> {
    const w = await this.get<SettingsWire>("/v1/users/me/settings");
    return { hour: w.settle_reminder_hour, minute: w.settle_reminder_minute };
  }

  async balance(): Promise<PointBalance> {
    const w = await this.get<BalanceWire>("/v1/points");
    return { total: n(w.total), available: n(w.available), pending: n(w.pending), held: n(w.held), monthlyEarned: n(w.monthly_earned), monthlyCap: n(w.monthly_cap) };
  }

  async ledger(limit: number): Promise<LedgerEntry[]> {
    const rows = await this.get<LedgerWire[]>(`/v1/points/ledger?${new URLSearchParams({ limit: String(limit) })}`);
    return rows.map((r) => ({ id: String(r.id), entryType: r.entry_type, sourceType: r.source_type, verifyState: r.verify_state, amount: n(r.amount), createdAt: r.created_at }));
  }

  private get<T>(path: string): Promise<T> {
    return callAsAccount<T>(this.api, { method: "GET", path, accessToken: this.accessToken });
  }
}
