import type { RecordData } from "../record/RecordEntry";
import type { KnownCard } from "./ParsedDraft";

/** 한 번에 내놓는 카드 수 — 칩 한두 줄에 들어가는 만큼(앱 maxUsableCards) */
export const MAX_USABLE_CARDS = 6;

/**
 * 기록할 때 고를 수 있는 카드들 (앱 usable_cards.dart `usableCards`에서 옮김, 앱 §15-1 · 2026-12-02 대표 요청).
 * 대화의 문장 속 카드 이름 알아보기 · 「어떤 결제수단을 이용했나요?」 버튼 · 초안 수정 시트의 카드 칩이 **이 목록 하나**를 쓴다.
 * - 등록한 카드는 전부 넣는다(등록한 순서). 아직 한 번도 안 쓴 카드도 처음부터 뜬다
 * - 그 뒤에 최근 기록에 적은 카드 이름을 많이 쓴 순서로, 합쳐서 [MAX_USABLE_CARDS]장까지. 등록하지 않고 그냥 적은 카드도 남는다
 * - 같은 이름은 한 번만. 기록에서 온 카드의 종류는 그 이름으로 가장 많이 쓴 것(없으면 신용카드)
 */
export function usableCards(owned: readonly KnownCard[], records: readonly RecordData[]): KnownCard[] {
  const counts = new Map<string, number>();
  const methods = new Map<string, Map<string, number>>();
  for (const r of records) {
    const name = r.cardName?.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    if (r.paymentMethod === "credit_card" || r.paymentMethod === "check_card") {
      const by = methods.get(name) ?? new Map<string, number>();
      by.set(r.paymentMethod, (by.get(r.paymentMethod) ?? 0) + 1);
      methods.set(name, by);
    }
  }
  const result: KnownCard[] = owned.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), method: c.method }));
  const seen = new Set(result.map((c) => c.name));
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  for (const [name] of ranked) {
    if (result.length >= MAX_USABLE_CARDS) break;
    if (seen.has(name)) continue;
    seen.add(name);
    result.push({ name, method: dominant(methods.get(name)) ?? "credit_card" });
  }
  return result;
}

function dominant(by: Map<string, number> | undefined): string | null {
  if (!by?.size) return null;
  return [...by.entries()].sort((a, b) => b[1] - a[1])[0][0];
}
