import { CategoryCatalog } from "@/domain/record/CategoryCatalog";
import { KINDS, type RecordData, RecordEntry } from "@/domain/record/RecordEntry";
import type { CategorySum, KindTotals, RecordStatsReader } from "@/domain/record/RecordStatsReader";

// 기록 행 목록으로 집계한다 — D1 SQL 집계(D1RecordStatsReader)와 같은 결과.
// 로그인한 사람(85-login 5-2): 서버에 집계 API 가 없어(백엔드 §1-9) 그 기간의 기록을 받아 여기서 계산한다.
// 테스트: InMemoryRecordStatsReader 가 이 클래스를 그대로 쓴다 — 두 경로가 같은 계산이다
const tally = (rows: RecordData[], key: (r: RecordData) => string | null, value: (r: RecordData) => number) =>
  rows.reduce<Record<string, number>>((acc, r) => {
    const k = key(r);
    if (k !== null) acc[k] = (acc[k] ?? 0) + value(r);
    return acc;
  }, {});

export class ListStatsReader implements RecordStatsReader {
  /** [rows] 는 기간(양 끝 포함)의 기록 행. 구분은 여기서 거른다 */
  constructor(private readonly rows: (from: string, to: string) => Promise<RecordData[]>) {}

  private async range(from: string, to: string, kind?: RecordData["kind"]): Promise<RecordData[]> {
    return (await this.rows(from, to)).filter((r) => r.date >= from && r.date <= to && (!kind || r.kind === kind));
  }

  async kindTotals(from: string, to: string): Promise<KindTotals> {
    const rows = await this.range(from, to);
    const of = (kind: RecordData["kind"]) => {
      const list = rows.filter((r) => r.kind === kind);
      return { sum: list.reduce((s, r) => s + r.amount, 0), count: list.length };
    };
    return Object.fromEntries(KINDS.map((k) => [k, of(k)])) as KindTotals;
  }

  async dailyExpense(from: string, to: string): Promise<Record<string, number>> {
    return tally(await this.range(from, to, "expense"), (r) => r.date, (r) => r.amount);
  }

  async categoryExpense(from: string, to: string): Promise<CategorySum[]> {
    return Object.entries(tally(await this.range(from, to, "expense"), (r) => r.categoryId ?? CategoryCatalog.uncategorizedExpense, (r) => r.amount))
      .map(([categoryId, sum]) => ({ categoryId, sum }))
      .sort((a, b) => b.sum - a.sum || a.categoryId.localeCompare(b.categoryId));
  }

  async categoryTotal(from: string, to: string, categoryId: string): Promise<{ sum: number; count: number }> {
    const list = (await this.range(from, to)).filter((r) => (r.categoryId ?? (r.kind === "expense" ? CategoryCatalog.uncategorizedExpense : null)) === categoryId);
    return { sum: list.reduce((s, r) => s + r.amount, 0), count: list.length };
  }

  async reasonCounts(from: string, to: string): Promise<Record<string, number>> {
    return tally(await this.range(from, to, "expense"), (r) => r.reason, () => 1);
  }

  async feelingCounts(from: string, to: string): Promise<Record<string, number>> {
    return tally(await this.range(from, to, "expense"), (r) => r.feeling, () => 1);
  }

  async impulseRegretCount(from: string, to: string): Promise<number> {
    return (await this.range(from, to, "expense")).filter((r) => r.reason === "impulse" && (r.feeling === "unsatisfied" || r.feeling === "regret")).length;
  }

  async recordsBetween(from: string, to: string, limit: number): Promise<RecordEntry[]> {
    return (await this.range(from, to))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map(RecordEntry.restore);
  }

  async recordsOn(date: string): Promise<RecordEntry[]> {
    return (await this.range(date, date)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(RecordEntry.restore);
  }
}
