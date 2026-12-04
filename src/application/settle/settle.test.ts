import { describe, expect, it } from "vitest";
import { settleContent, settleToastText } from "@/content/settle.content";
import { AccountRejectedError } from "@/domain/auth/errors";
import type { RecordData } from "@/domain/record/RecordEntry";
import { DayReview } from "@/domain/settle/DayReview";
import { SettleNotOpenError } from "@/domain/settle/errors";
import { IsoWeek } from "@/domain/settle/IsoWeek";
import type { SettlementGateway } from "@/domain/settle/ports";
import { SettleGate } from "@/domain/settle/SettleGate";
import { SettleKey } from "@/domain/settle/SettleKey";
import { settleOutcome } from "@/domain/settle/SettleOutcome";
import { GetHomeSettleService, GetPointsService, GetSettleCalendarService, SettleDayService } from "./SettleServices";

// 하루 마무리 · SVX (85-login §11)

/** 한국 시간 [hhmm] 의 2026-12-04 */
const at = (hhmm: string) => ({ now: () => new Date(`2026-12-04T${hhmm}:00+09:00`) });

describe("SettleKey — 앱 settle_key.dart 와 같은 값", () => {
  it("앱 함수로 만든 기준값과 같다(기기 · 날짜가 같으면 같은 번호)", () => {
    const device = "3f6c1a2e-9b7d-4e21-8c3a-5d0f1e2b4a6c";
    expect(SettleKey.of(device, "2026-12-04").toString()).toBe("67145ea3-2fd4-494c-9a41-3e99efdf6fc2");
    expect(SettleKey.of(device, "2026-01-09").toString()).toBe("4ead13d0-9fcc-4f0f-962b-77da0a487cf1");
    expect(SettleKey.of("기기-한글", "2025-12-31").toString()).toBe("4d2685f2-f8ee-4847-8fed-6a0ce174dbe1");
  });

  it("UUID v4 꼴이다(서버는 그 밖의 꼴을 거절한다)", () => {
    expect(SettleKey.of("d", "2026-12-04").toString()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("settleOutcome — 앱 _outcomeFrom 과 같은 판정", () => {
  const o = (over: Partial<Parameters<typeof settleOutcome>[0]>) => settleOutcome({ dayType: "rewardable", delayDays: 0, reward: 70, alreadySettled: false, reasons: [], ...over });
  it("사유 코드가 먼저, 그다음 날의 종류", () => {
    expect(o({})).toBe("today");
    expect(o({ delayDays: 2, reward: 35 })).toBe("late");
    expect(o({ delayDays: 5, reward: 0 })).toBe("tooLate");
    expect(o({ reward: 0, reasons: ["monthly_cap_reached_zero"] })).toBe("capped");
    expect(o({ reward: 20, reasons: ["monthly_cap_capped"] })).toBe("cappedPartial");
    expect(o({ dayType: "no_spend", reward: 70 })).toBe("noSpendRewarded");
    expect(o({ dayType: "no_spend", reward: 0, reasons: ["no_spend_limit_reached"] })).toBe("noSpendNoReward");
    expect(o({ dayType: "no_spend", delayDays: 1, reward: 0, reasons: ["no_spend_requires_same_day"] })).toBe("noSpendLate");
    expect(o({ dayType: "transfer_only", reward: 0 })).toBe("onlyRepayment");
    expect(o({ dayType: "import_only", reward: 0 })).toBe("importOnly");
    expect(o({ alreadySettled: true })).toBe("alreadyRewarded");
  });

  it("알림 문구: 연속 일수를 모르면 그 구절을 뺀다", () => {
    const base = { date: "2026-12-04", total: 70, dailyPoints: 70, weekBonus: 0 } as const;
    expect(settleToastText({ ...base, outcome: "today", progress: { streak: 3, weekDays: 4 } })).toBe("오늘 마무리 완료 · +70 SVX 적립 · 연속 3일");
    expect(settleToastText({ ...base, outcome: "today", progress: null })).toBe("오늘 마무리 완료 · +70 SVX 적립");
    expect(settleToastText({ ...base, total: 0, dailyPoints: 0, outcome: "tooLate", progress: null })).toBe(settleContent.toast.tooLate);
  });
});

describe("SettleGate — 오늘은 마무리 시각부터, 지난 날은 언제든, 미래는 안 된다", () => {
  const gate = SettleGate.of(21, 0);
  it("한국 시간으로 본다", () => {
    expect(gate.opens("2026-12-04", at("20:59"))).toBe(false);
    expect(gate.opens("2026-12-04", at("21:00"))).toBe(true);
    expect(gate.opens("2026-12-03", at("09:00"))).toBe(true);
    expect(gate.opens("2026-12-05", at("23:00"))).toBe(false);
    expect(SettleGate.of(7, 5).label).toBe("07:05");
    expect(SettleGate.of(25, 0)).toBe(SettleGate.DEFAULT);
  });
});

describe("IsoWeek — 완벽한 주 ★ 는 그 주 일요일", () => {
  it("2026-W48 은 11/23(월)~11/29(일), 연말 주도 맞다", () => {
    expect(IsoWeek.sundayOf("2026-W48")).toBe("2026-11-29");
    expect(IsoWeek.sundayOf("2026-W01")).toBe("2026-01-04");
    expect(IsoWeek.sundayOf("2020-W53")).toBe("2021-01-03");
    expect(IsoWeek.sundayOf("bad")).toBeNull();
  });
});

let n = 0;
const rec = (over: Partial<RecordData>): RecordData => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, kind: "expense", amount: 1000, date: "2026-12-04", categoryId: null, title: null, paymentMethod: null,
  cardName: null, reason: null, feeling: null, memo: null, imageKey: null, createdAt: "t", updatedAt: "t", ...over,
});

describe("DayReview — 앱 돌아보기와 같은 집계", () => {
  it("수입 · 지출 합계, 이유는 지출만 · 이유 목록 순서, 결제수단은 카드 이름 우선", () => {
    const r = DayReview.of([
      rec({ amount: 9000, reason: "impulse", feeling: "regret", paymentMethod: "credit_card", cardName: "삼성카드" }),
      rec({ amount: 4000, reason: "need", paymentMethod: "cash" }),
      rec({ amount: 1000, reason: "impulse", paymentMethod: "credit_card", cardName: "삼성카드" }),
      rec({ kind: "income", amount: 50000, reason: null, feeling: "proud" }),
      rec({ amount: 500 }),
    ]);
    expect([r.income, r.expense, r.count]).toEqual([50000, 14500, 5]);
    expect(r.reasons).toEqual([{ key: "need", count: 1, sum: 4000 }, { key: "impulse", count: 2, sum: 10000 }]);
    expect(r.feelings).toEqual([{ key: "regret", count: 1, sum: 9000 }, { key: "proud", count: 1, sum: 50000 }]);
    expect(r.payments).toEqual([{ card: "삼성카드", method: null, sum: 10000 }, { card: null, method: "cash", sum: 4000 }, { card: null, method: null, sum: 500 }]);
  });
});

/** 가짜 백엔드 — 부른 것을 기록한다 */
const gateway = (over: Partial<SettlementGateway> = {}) => {
  const calls: string[] = [];
  const g: SettlementGateway = {
    preview: async (date) => (calls.push(`preview ${date}`), { date, delayDays: 0, dayType: "rewardable", settled: false, expectedReward: 70, expectedWeekBonus: 0, reasons: [] }),
    settle: async (date, key) => (calls.push(`settle ${date} ${key}`), { date, delayDays: 0, dayType: "rewardable", reward: 70, weekBonus: 0, reasons: [] }),
    streak: async () => ({ current: 3, best: 5, perfectWeekCount: 1, daysToPerfectWeek: 3 }),
    month: async () => ({ settled: ["2026-12-01"], perfectWeekSundays: [] }),
    gate: async () => ({ hour: 21, minute: 0 }),
    balance: async () => ({ total: 140, available: 0, pending: 140, held: 0, monthlyEarned: 140, monthlyCap: 3000 }),
    ledger: async () => [],
    ...over,
  };
  return { g, calls };
};
const DEC = { start: "2026-12-01", days: 31, key: "2026-12" };

describe("GetSettleCalendarService", () => {
  it("마무리한 날은 미리보기를 묻지 않는다. 오늘은 시각 전이면 「시각 전」, 지나면 예상 보상", async () => {
    const { g, calls } = gateway();
    expect((await new GetSettleCalendarService(g, at("22:00")).execute(DEC, "2026-12-01")).day).toEqual({ kind: "settled" });
    expect((await new GetSettleCalendarService(g, at("20:00")).execute(DEC, "2026-12-04")).day).toEqual({ kind: "beforeGate", gate: "21:00" });
    expect((await new GetSettleCalendarService(g, at("22:00")).execute(DEC, "2026-12-04")).day).toMatchObject({ kind: "open", preview: { expectedReward: 70 }, outcome: null });
    expect(calls).toEqual(["preview 2026-12-04"]);
  });

  it("보상이 0 이면 이유를 고르고, 서버가 받지 않는 날(400)은 서버 문장을 그대로", async () => {
    const zero = gateway({ preview: async (date) => ({ date, delayDays: 5, dayType: "rewardable", settled: false, expectedReward: 0, expectedWeekBonus: 0, reasons: [] }) });
    expect((await new GetSettleCalendarService(zero.g, at("10:00")).execute(DEC, "2026-12-02")).day).toMatchObject({ kind: "open", outcome: "tooLate" });
    const blocked = gateway({ preview: async () => Promise.reject(new AccountRejectedError("invalid_settlement_date", "가입하기 전 날짜는 마무리할 수 없어요.", 400)) });
    expect((await new GetSettleCalendarService(blocked.g, at("10:00")).execute(DEC, "2026-12-02")).day).toEqual({ kind: "blocked", message: "가입하기 전 날짜는 마무리할 수 없어요." });
  });
});

describe("SettleDayService", () => {
  it("기기 · 날짜로 정해진 번호를 보내고, 연속 달성을 붙인다", async () => {
    const { g, calls } = gateway();
    const r = await new SettleDayService(g, at("21:30")).execute("2026-12-04", "dev");
    expect(calls).toEqual([`settle 2026-12-04 ${SettleKey.of("dev", "2026-12-04")}`]);
    expect(r).toEqual({ date: "2026-12-04", outcome: "today", total: 70, dailyPoints: 70, weekBonus: 0, progress: { streak: 3, weekDays: 4 } });
  });

  it("마무리 시각 전 · 미래는 서버에 보내지 않는다. 연속 달성을 못 읽으면 progress 없음", async () => {
    const { g, calls } = gateway({ streak: async () => Promise.reject(new Error("x")) });
    await expect(new SettleDayService(g, at("20:00")).execute("2026-12-04", "dev")).rejects.toBeInstanceOf(SettleNotOpenError);
    await expect(new SettleDayService(g, at("22:00")).execute("2026-12-05", "dev")).rejects.toBeInstanceOf(SettleNotOpenError);
    expect(calls).toEqual([]);
    expect((await new SettleDayService(g, at("22:00")).execute("2026-12-03", "dev")).progress).toBeNull();
  });
});

describe("홈 · 포인트", () => {
  it("홈: 오늘 마무리 여부 · 시각 · 연속 달성", async () => {
    const { g } = gateway({ month: async () => ({ settled: ["2026-12-04"], perfectWeekSundays: [] }), gate: async () => ({ hour: 20, minute: 30 }) });
    expect(await new GetHomeSettleService(g, at("20:40")).execute()).toMatchObject({ todaySettled: true, gateOpen: true, gate: "20:30", streak: { current: 3 } });
  });

  it("포인트: 내역 이름 · 상태는 앱과 같고, 모르는 상태는 「확인 중」. 내역을 못 읽어도 잔액은 보여 준다", async () => {
    const { g } = gateway({
      ledger: async () => [
        { id: "1", entryType: "EARN", sourceType: "SETTLEMENT_DAILY", verifyState: "PENDING", amount: 70, createdAt: "2026-12-04T12:00:00Z" },
        { id: "2", entryType: "REVERSAL", sourceType: "SETTLEMENT_DAILY", verifyState: "CONFIRMED", amount: -70, createdAt: "2026-12-04T12:00:00Z" },
        { id: "3", entryType: "EARN", sourceType: "WEEKLY_BONUS", verifyState: "WHAT", amount: 200, createdAt: "2026-12-04T12:00:00Z" },
      ],
    });
    const v = await new GetPointsService(g).execute();
    expect(v.ledger?.map((r) => [r.title, r.state, r.countsInBalance])).toEqual([["daily", "pending", true], ["reversal", "confirmed", true], ["weekBonus", "held", false]]);
    const broken = gateway({ ledger: async () => Promise.reject(new Error("x")) });
    expect(await new GetPointsService(broken.g).execute()).toMatchObject({ balance: { total: 140 }, ledger: null });
  });
});
