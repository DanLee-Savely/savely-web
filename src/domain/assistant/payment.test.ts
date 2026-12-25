import { describe, expect, it } from "vitest";
import type { RecordData } from "../record/RecordEntry";
import type { KnownCard } from "./ParsedDraft";
import { choiceApplies, choicesFor, matchPaymentAnswer, needsPaymentAnswer, type PaymentChoice, paymentChoices } from "./PaymentAsk";
import { MAX_USABLE_CARDS, usableCards } from "./UsableCards";

// 결제수단 되묻기 · 고를 수 있는 카드 — 앱 test/payment_ask_test.dart · test/usable_cards_test.dart 와 같은 규칙(앱 §15)

const woori: KnownCard = { name: "우리카드", method: "credit_card" };
const toss: KnownCard = { name: "토스뱅크", method: "check_card" };
const cash: PaymentChoice = { method: "cash", cardName: null };
const transfer: PaymentChoice = { method: "bank_transfer", cardName: null };
const wooriChoice: PaymentChoice = { method: "credit_card", cardName: "우리카드" };
const tossChoice: PaymentChoice = { method: "check_card", cardName: "토스뱅크" };
const label = (c: PaymentChoice) => c.cardName ?? { credit_card: "신용카드", check_card: "체크카드", cash: "현금", bank_transfer: "계좌이체" }[c.method];

describe("선택지", () => {
  it("등록한 카드(목록 순서) → 현금 → 계좌이체. 한 장이어도 현금 · 계좌이체를 함께 보여 준다", () => {
    expect(paymentChoices([woori, toss]).map(label)).toEqual(["우리카드", "토스뱅크", "현금", "계좌이체"]);
    expect(paymentChoices([woori]).map(label)).toEqual(["우리카드", "현금", "계좌이체"]);
  });
  it("카드가 없으면 신용카드 · 체크카드 · 현금 · 계좌이체. 카드를 고르면 그 카드의 종류가 함께 정해진다", () => {
    expect(paymentChoices([]).map(label)).toEqual(["신용카드", "체크카드", "현금", "계좌이체"]);
    expect(paymentChoices([woori, toss])[1]).toEqual(tossChoice);
  });
});

describe("물어야 하는가", () => {
  const needs = (method: string | null, o: { card?: string; expense?: boolean; hasCards?: boolean } = {}) =>
    needsPaymentAnswer({ isExpense: o.expense ?? true, method, cardName: o.card ?? null, hasCards: o.hasCards ?? true });
  it("결제수단이 빈 지출은 묻는다 — 카드가 없어도. 지출이 아니면 묻지 않는다", () => {
    expect([needs(null), needs(null, { hasCards: false }), needs(null, { expense: false })]).toEqual([true, true, false]);
  });
  it("현금 · 계좌이체 · 기타라고 적었으면 묻지 않는다", () => {
    expect(["cash", "bank_transfer", "other"].map((m) => needs(m))).toEqual([false, false, false]);
  });
  it("카드라고만 적고 어느 카드인지 모르면, 고를 카드가 있을 때 묻는다", () => {
    expect([needs("credit_card"), needs("check_card"), needs("credit_card", { hasCards: false }), needs("credit_card", { card: "우리카드" })]).toEqual([true, true, false, false]);
  });
  it("기다리는 것이 전부 「카드」라고 적은 초안이면 카드만 보여 준다", () => {
    const all = paymentChoices([woori, toss]);
    expect(choicesFor(all, ["credit_card"]).map(label)).toEqual(["우리카드", "토스뱅크"]);
    expect(choicesFor(all, ["credit_card", null])).toEqual(all);
    expect(choicesFor(all, [])).toEqual([]);
  });
  it("현금 · 계좌이체는 빈 초안에만, 카드는 「카드」라고 적은 초안에도 채운다", () => {
    expect([choiceApplies(cash, null), choiceApplies(cash, "credit_card"), choiceApplies(wooriChoice, null), choiceApplies(wooriChoice, "check_card"), choiceApplies(wooriChoice, "cash")]).toEqual([true, false, true, true, false]);
  });
});

describe("글자로 답하기", () => {
  const all = paymentChoices([woori, toss]);
  const match = (text: string) => matchPaymentAnswer(text, all);
  it("선택지 이름만 적으면 답이다 — 조사 · 높임말 · 띄어쓰기는 본다", () => {
    expect([match("우리카드"), match("우리카드로"), match("우리 카드요")]).toEqual([wooriChoice, wooriChoice, wooriChoice]);
    expect(match("토스뱅크로요")).toEqual(tossChoice);
    expect([match("현금"), match("현금이요"), match("현금으로.")]).toEqual([cash, cash, cash]);
    expect([match("계좌이체"), match("이체"), match("송금으로")]).toEqual([transfer, transfer, transfer]);
  });
  it("다른 말이 섞이면 답이 아니다", () => {
    for (const t of ["우리카드 등록해줘", "우리카드 점심 9천원", "카드", "삼성카드", ""]) expect(match(t), t).toBeNull();
  });
  it("이름이 「로」로 끝나는 카드도 알아본다. 카드가 없을 때의 선택지는 「신용」 「체크」로도 답한다", () => {
    const zero: PaymentChoice = { method: "check_card", cardName: "제로" };
    expect([matchPaymentAnswer("제로", [zero]), matchPaymentAnswer("제로로", [zero])]).toEqual([zero, zero]);
    const none = paymentChoices([]);
    expect([matchPaymentAnswer("신용카드로", none)?.method, matchPaymentAnswer("체크", none)?.method]).toEqual(["credit_card", "check_card"]);
  });
});

let n = 0;
const spend = (card: string | null, method = "credit_card"): RecordData => ({
  id: `r${++n}`, kind: "expense", amount: 1000, date: "2026-12-01", categoryId: null, title: null, paymentMethod: method, cardName: card,
  reason: null, feeling: null, memo: null, imageKey: null, createdAt: "t", updatedAt: "t",
});

describe("usableCards — 고를 수 있는 카드", () => {
  it("등록한 카드가 앞에, 기록에 적은 카드가 뒤에. 등록하지 않았어도 기록에 적어 온 카드는 나온다", () => {
    expect(usableCards([toss], [spend("우리카드"), spend("우리카드")])).toEqual([toss, woori]);
    expect(usableCards([], [spend("우리카드")]).map((c) => c.name)).toEqual(["우리카드"]);
  });
  it("같은 이름은 한 번만 — 종류는 등록한 것을 따른다. 기록에 적은 카드는 많이 쓴 순서, 종류는 가장 많이 쓴 것", () => {
    expect(usableCards([{ name: "우리카드", method: "check_card" }], [spend("우리카드")])).toEqual([{ name: "우리카드", method: "check_card" }]);
    expect(usableCards([], [spend("가카드"), spend("나카드"), spend("나카드")]).map((c) => c.name)).toEqual(["나카드", "가카드"]);
    expect(usableCards([], [spend("우리카드", "check_card"), spend("우리카드", "check_card"), spend("우리카드")])[0].method).toBe("check_card");
  });
  it("합쳐서 여섯 장까지 — 등록한 카드는 넘어도 전부 넣는다. 빈 이름은 세지 않는다", () => {
    expect(usableCards([], Array.from({ length: 9 }, (_, i) => spend(`카드${i}`)))).toHaveLength(MAX_USABLE_CARDS);
    const owned = usableCards(Array.from({ length: 8 }, (_, i) => ({ name: `등록${i}`, method: "credit_card" })), [spend("우리카드")]);
    expect([owned.length, owned.some((c) => c.name === "우리카드")]).toEqual([8, false]);
    expect(usableCards([{ name: "  ", method: "credit_card" }], [spend(null), spend("  ")])).toEqual([]);
  });
});
