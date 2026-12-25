import { REASONS, type RecordData } from "@/domain/record/RecordEntry";

export type Tally = { key: string; count: number; sum: number };
/** 결제수단 묶음 — 카드 이름이 있으면 그 이름, 없으면 결제수단 값, 둘 다 없으면 null(「결제수단 없음」) */
export type PayTally = { card: string | null; method: string | null; sum: number };

// 하루 돌아보기의 내용 — 그날 기록에서 계산한다(앱 day_detail_screen.dart DayReviewContent 와 같은 규칙).
// 숫자와 사실만 담는다 — 「충동적이 많네요」 같은 평가는 붙이지 않는다
export class DayReview {
  private constructor(
    readonly income: number,
    readonly expense: number,
    /** 왜 썼나요 — 지출만, 이유를 고른 것만. 순서는 이유 목록 순서(날마다 자리가 바뀌지 않게) */
    readonly reasons: Tally[],
    /** 그때 기분 — 기분을 남긴 기록(구분 무관), 처음 나온 순서 */
    readonly feelings: Tally[],
    /** 무엇으로 냈나 — 지출만, 처음 나온 순서 */
    readonly payments: PayTally[],
    readonly count: number,
  ) {}

  static of(records: RecordData[]): DayReview {
    const sum = (kind: RecordData["kind"]) => records.filter((r) => r.kind === kind).reduce((s, r) => s + r.amount, 0);
    const expenses = records.filter((r) => r.kind === "expense");
    const reasons = tally(expenses.filter((r) => r.reason), (r) => r.reason as string);
    const order = (t: Tally) => REASONS.indexOf(t.key as (typeof REASONS)[number]);
    return new DayReview(sum("income"), sum("expense"), reasons.sort((a, b) => order(a) - order(b)), tally(records.filter((r) => r.feeling), (r) => r.feeling as string), payments(expenses), records.length);
  }
}

function tally(rows: RecordData[], key: (r: RecordData) => string): Tally[] {
  const map = new Map<string, Tally>();
  for (const r of rows) {
    const k = key(r);
    const t = map.get(k) ?? { key: k, count: 0, sum: 0 };
    map.set(k, { key: k, count: t.count + 1, sum: t.sum + r.amount });
  }
  return [...map.values()];
}

function payments(expenses: RecordData[]): PayTally[] {
  const map = new Map<string, PayTally>();
  for (const r of expenses) {
    const card = r.cardName || null;
    const id = card ? `card:${card}` : `method:${r.paymentMethod ?? ""}`;
    const t = map.get(id) ?? { card, method: card ? null : r.paymentMethod, sum: 0 };
    map.set(id, { ...t, sum: t.sum + r.amount });
  }
  return [...map.values()];
}
