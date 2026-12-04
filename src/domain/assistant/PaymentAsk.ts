import type { KnownCard } from "./ParsedDraft";

// 결제수단 되묻기 (앱 payment_ask.dart 에서 옮김, 앱 docs/record-chat-assist-additions.md §15 · 2026-11-27 대표 확인).
// 지출 문장에 결제수단이 없으면 초안 아래에서 「어떤 결제수단을 이용했나요?」 하고 묻는다. 선택지는 고를 수 있는 카드 · 현금 · 계좌이체다.
// **묻기만 한다** — 답하지 않아도 저장된다(결제수단은 선택 항목). 카드가 한 장이어도 그 카드로 넘겨짚지 않는다 — 현금이나 계좌이체로 냈을 수 있다.
// 전부 순수 함수다. 앱 test/payment_ask_test.dart 가 규칙의 정본이고, 웹 PaymentAsk.test.ts 가 같은 것을 본다

/** 선택지 하나 — 고를 수 있는 카드이거나, 이름 없는 결제수단(현금 · 계좌이체 …)이다. 버튼 글자는 화면이 정한다(카드 이름 또는 결제수단 이름) */
export type PaymentChoice = { method: string; cardName: string | null };

const CARD_METHODS = ["credit_card", "check_card"];
export const isCardMethod = (method: string | null): boolean => method !== null && CARD_METHODS.includes(method);

/** 카드가 아닌 선택지를 부르는 말 — 글자로 답할 때 본다(첫 낱말이 그 결제수단의 이름이다) */
const METHOD_WORDS: Record<string, string[]> = {
  credit_card: ["신용카드", "신용"],
  check_card: ["체크카드", "체크"],
  cash: ["현금"],
  bank_transfer: ["계좌이체", "이체", "송금"],
};

/**
 * 물어볼 수 있는 선택지 전부. 순서가 곧 버튼 순서다.
 * 고를 수 있는 카드가 있으면: 카드(목록 순서) → 현금 → 계좌이체. 없으면: 신용카드 → 체크카드 → 현금 → 계좌이체
 */
export function paymentChoices(cards: readonly KnownCard[]): PaymentChoice[] {
  const named = cards.filter((c) => c.name.trim()).map((c): PaymentChoice => ({ method: c.method, cardName: c.name.trim() }));
  const head: PaymentChoice[] = named.length ? named : [{ method: "credit_card", cardName: null }, { method: "check_card", cardName: null }];
  return [...head, { method: "cash", cardName: null }, { method: "bank_transfer", cardName: null }];
}

/**
 * 이 초안에 결제수단을 물어야 하는가. 지출이 아니면 묻지 않고, 결제수단이 비었으면 묻는다.
 * 카드라고만 적고(`카드로`) 어느 카드인지 정해지지 않았으면 고를 카드가 있을 때 묻는다. 그 밖(현금 · 계좌이체 · 기타, 이름까지 정해진 카드)은 묻지 않는다
 */
export function needsPaymentAnswer(d: { isExpense: boolean; method: string | null; cardName: string | null; hasCards: boolean }): boolean {
  if (!d.isExpense) return false;
  if (d.method === null) return true;
  return isCardMethod(d.method) && !d.cardName && d.hasCards;
}

/** 지금 보여 줄 선택지. [waiting]은 답을 기다리는 초안들의 지금 결제수단 — 전부 「카드」라고 적은 것이면 카드만 보여 준다(카드로 냈다는데 현금을 권하지 않는다) */
export function choicesFor(all: readonly PaymentChoice[], waiting: readonly (string | null)[]): PaymentChoice[] {
  if (!waiting.length) return [];
  return waiting.every(isCardMethod) ? all.filter((c) => c.cardName !== null) : [...all];
}

/** [choice]를 결제수단이 [current]인 초안에 채워도 되는가. 비어 있으면 무엇이든, 「카드」라고 적은 초안에는 카드만(현금 · 계좌이체로 바꾸지 않는다) */
export function choiceApplies(choice: PaymentChoice, current: string | null): boolean {
  return current === null || (isCardMethod(current) && choice.cardName !== null);
}

const POLITE = /(?:이에요|예요|입니다|이요|요)$/;
const BY = /(?:으로|로)$/;
const squeeze = (s: string): string => s.replace(/\s+/g, "");

/** 띄어쓰기와 끝의 문장부호를 뗀 글자, 거기서 높임말(`요`)을 뗀 글자, 조사(`로`)까지 뗀 글자 */
function readings(text: string): Set<string> {
  const raw = squeeze(text).replace(/[.!?~,]+$/, "");
  const plain = raw.replace(POLITE, "");
  const set = new Set([raw, plain, plain.replace(BY, "")]);
  set.delete("");
  return set;
}

/**
 * 글자로 적은 답이 선택지 가운데 무엇인가. 아니면 null.
 * **선택지 이름만 적었을 때**만 답이다 — `우리카드` · `우리카드로` · `현금이요`. 다른 말이 섞이면 답이 아니다(`우리카드 등록해줘`는 카드 등록이다)
 */
export function matchPaymentAnswer(text: string, choices: readonly PaymentChoice[]): PaymentChoice | null {
  // 이름 자체가 `로` · `요`로 끝나는 카드도 있다 — 뗀 것과 떼지 않은 것을 모두 본다
  const said = readings(text);
  if (!said.size) return null;
  for (const c of choices) {
    const names = c.cardName !== null ? [c.cardName] : (METHOD_WORDS[c.method] ?? []);
    if (names.some((n) => said.has(squeeze(n)))) return c;
  }
  return null;
}
