import { describe, expect, it } from "vitest";
import { ListMonthRecordsService } from "@/application/record/ListMonthRecordsService";
import { CreateRecordService } from "@/application/record/CreateRecordService";
import { ConsentRequiredError, SessionEndedError } from "@/domain/auth/errors";
import { DailyRecordLimitError, InvalidRecordError, RecordLockedError } from "@/domain/record/errors";
import { RecordEntry } from "@/domain/record/RecordEntry";
import { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import { BackendCardDirectory } from "@/infrastructure/card/BackendCardDirectory";
import { BackendRecordStore } from "./BackendRecordStore";
import { ListStatsReader } from "./ListStatsReader";
import { NoImageStorage } from "./NoImageStorage";

// 로그인한 계정의 기록 — 백엔드 /v1/records 연결(85-login 5-2)

const clock = { now: () => new Date("2026-12-04T03:00:00Z") }; // 한국 2026-12-04
const CARD = "11111111-1111-4111-8111-111111111111";
const OLD_CARD = "22222222-2222-4222-8222-222222222222";
const CARDS = [
  { id: CARD, name: "삼성카드", payment_method: "credit_card", liability_id: null, is_active: true },
  { id: OLD_CARD, name: "옛카드", payment_method: "check_card", liability_id: null, is_active: false },
];
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const wire = (n: number, date: string, over: Record<string, unknown> = {}) => ({
  id: uuid(n), kind: "expense", amount: "9000", record_date: date, payment_method: null, category_id: "food", title: null, memo: null, reason: null, feeling: null,
  owned_card_id: null, recurring_item_id: null, target_liability_id: null, auto_classified: false, classification_reason: null,
  created_at: `2026-12-01T00:00:${String(n % 60).padStart(2, "0")}.000Z`, updated_at: "2026-12-01T00:00:00.000Z", ...over,
});

type Call = { method: string; path: string; body: unknown; auth: string | null };
type Route = (call: Call) => { status: number; body: unknown } | undefined;

/** 가짜 백엔드 — 경로마다 응답을 고른다. 카드 목록은 기본으로 답한다 */
const backend = (route: Route) => {
  const calls: Call[] = [];
  const fetcher = (async (url: URL | string, init?: RequestInit) => {
    const u = new URL(String(url));
    const call = { method: init?.method ?? "GET", path: u.pathname + u.search, body: init?.body ? JSON.parse(String(init.body)) : undefined, auth: new Headers(init?.headers).get("authorization") };
    calls.push(call);
    const hit = route(call) ?? (u.pathname === "/v1/cards" ? { status: 200, body: { success: true, data: CARDS } } : { status: 404, body: { success: false, error: { code: "not_found" } } });
    return new Response(JSON.stringify(hit.body), { status: hit.status });
  }) as typeof fetch;
  const api = new BackendApiClient("https://api.test", null, null, fetcher);
  const store = new BackendRecordStore(api, "acc", new BackendCardDirectory(api, "acc"));
  return { store, calls };
};
const ok = (data: unknown) => ({ status: 200, body: { success: true, data } });
const fail = (status: number, code: string) => ({ status, body: { success: false, error: { code, message: "서버 문장" } } });
const draft = (over: Record<string, string> = {}) => ({
  kind: "expense", amount: "9000", date: "2026-12-03", categoryId: "food", title: "", paymentMethod: "credit_card", cardName: "삼성카드", reason: "", feeling: "", memo: "", ...over,
});

describe("BackendRecordStore", () => {
  it("새 기록: 웹 id 를 client_id 로, 빈 칸은 보내지 않고, 카드 이름은 카드 id 로 바꾼다. 서버가 저장한 값(서버 id)을 돌려준다", async () => {
    const { store, calls } = backend((c) => (c.method === "POST" ? ok(wire(9, "2026-12-03", { payment_method: "credit_card", owned_card_id: CARD })) : undefined));
    const create = new CreateRecordService(store, new NoImageStorage(), clock);
    const saved = await create.execute({ draft: draft(), image: null, clientId: uuid(1) });
    const post = calls.find((c) => c.method === "POST")!;
    expect(post).toMatchObject({ path: "/v1/records", auth: "Bearer acc" });
    expect(post.body).toEqual({ kind: "expense", amount: 9000, record_date: "2026-12-03", category_id: "food", payment_method: "credit_card", owned_card_id: CARD, client_id: uuid(1) });
    expect([saved.id, saved.cardName, saved.imageKey]).toEqual([uuid(9), "삼성카드", null]);
  });

  it("고치기: 모든 칸을 보내고 지운 칸은 null. 내려간 카드 이름도 이름표로 찾는다", async () => {
    const { store, calls } = backend((c) => (c.method === "PATCH" ? ok(wire(1, "2026-12-03")) : undefined));
    const entry = RecordEntry.create(uuid(1), draft({ paymentMethod: "check_card", cardName: "옛카드" }), clock);
    await store.update(entry);
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({
      kind: "expense", amount: 9000, record_date: "2026-12-03", category_id: "food", title: null, memo: null, payment_method: "check_card", reason: null, feeling: null, owned_card_id: OLD_CARD,
    });
  });

  it("없는 기록은 읽기 · 고치기 · 지우기 모두 null(없는 기록 안내로 이어진다)", async () => {
    const { store } = backend((c) => (c.path.startsWith("/v1/records/") ? fail(404, "record_not_found") : undefined));
    const entry = RecordEntry.create(uuid(1), draft(), clock);
    expect([await store.findById(uuid(1)), await store.update(entry), await store.delete(uuid(1))]).toEqual([null, null, null]);
  });

  it("서버 오류 코드를 웹 도메인 오류로 바꾼다", async () => {
    const cases: [string, number, unknown][] = [
      ["settled_record_locked", 409, RecordLockedError],
      ["daily_record_limit_exceeded", 429, DailyRecordLimitError],
      ["consent_required", 403, ConsentRequiredError],
      ["unauthorized", 401, SessionEndedError],
      ["invalid_record_date", 400, InvalidRecordError],
    ];
    for (const [code, status, type] of cases) {
      const { store } = backend((c) => (c.method === "POST" ? fail(status, code) : undefined));
      await expect(store.insert(RecordEntry.create(uuid(1), draft(), clock)), code).rejects.toBeInstanceOf(type);
    }
    const { store } = backend((c) => (c.method === "POST" ? fail(400, "invalid_record_date") : undefined));
    await expect(store.insert(RecordEntry.create(uuid(1), draft(), clock))).rejects.toMatchObject({ errors: { date: "DATE_OUT_OF_WINDOW" } });
  });

  it("한 달: 100건씩 마지막 id 를 cursor 로 넘겨 끝까지 받고, 날짜 최신순 · 같은 날은 만든 순서 역순으로 둔다", async () => {
    const rows = Array.from({ length: 130 }, (_, i) => wire(i + 1, `2026-11-${String((i % 28) + 1).padStart(2, "0")}`));
    const { store, calls } = backend((c) => {
      if (!c.path.startsWith("/v1/records?")) return undefined;
      const q = new URLSearchParams(c.path.split("?")[1]);
      const start = q.get("cursor") ? rows.findIndex((r) => r.id === q.get("cursor")) + 1 : 0;
      return ok(rows.slice(start, start + 100));
    });
    const month = await store.month("2026-11");
    expect(month).toHaveLength(130);
    expect(calls.filter((c) => c.path.startsWith("/v1/records?")).map((c) => c.path)).toEqual(["/v1/records?month=2026-11", `/v1/records?month=2026-11&cursor=${uuid(100)}`]);
    const dates = month.map((e) => e.toData().date);
    expect(dates).toEqual([...dates].sort().reverse());
    await store.month("2026-11"); // 같은 요청 안에서는 다시 받지 않는다
    expect(calls.filter((c) => c.path.startsWith("/v1/records?"))).toHaveLength(2);
  });

  it("집계: 기간이 걸친 달을 모두 받아 그 기간만 센다", async () => {
    const { store } = backend((c) => {
      if (c.path === "/v1/records?month=2026-11") return ok([wire(1, "2026-11-30"), wire(2, "2026-11-20")]);
      if (c.path === "/v1/records?month=2026-12") return ok([wire(3, "2026-12-01", { kind: "income", category_id: "salary", amount: "3000000" })]);
      return undefined;
    });
    const stats = new ListStatsReader((from, to) => store.between(from, to));
    const totals = await stats.kindTotals("2026-11-28", "2026-12-04");
    expect([totals.expense, totals.income]).toEqual([{ sum: 9000, count: 1 }, { sum: 3000000, count: 1 }]);
  });
});

describe("ListMonthRecordsService", () => {
  const reader = (n: number) => ({ month: async () => Array.from({ length: n }, (_, i) => RecordEntry.create(uuid(i + 1), draft({ paymentMethod: "", cardName: "" }), clock)) });

  it("50건씩 보여 주고 「더 보기」마다 50건 더. 다 보이면 더 보기 없음", async () => {
    const s = new ListMonthRecordsService(reader(120), clock);
    const first = await s.execute(undefined, undefined);
    expect([first.month.key, first.items.length, first.total, first.more]).toEqual(["2026-12", 50, 120, 100]);
    expect((await s.execute("2026-12", "100")).more).toBe(150);
    const last = await s.execute("2026-12", "150");
    expect([last.items.length, last.more]).toEqual([120, null]);
  });

  it("미래 달 · 이상한 show 는 이번 달 · 50건", async () => {
    const s = new ListMonthRecordsService(reader(3), clock);
    const r = await s.execute("2027-01", "abc");
    expect([r.month.key, r.items.length, r.more]).toEqual(["2026-12", 3, null]);
  });
});

describe("5-4 — 고정지출 · 카드 · 기록 연결(85-login §12)", () => {
  const item = (n: number, over: Record<string, unknown> = {}) => ({
    id: uuid(n), client_id: uuid(100 + n), kind: "expense", amount: "17000", day_of_month: 15, title: `항목${n}`, category_id: "subscription",
    payment_method: "credit_card", owned_card_id: CARD, skipped_month: null, deleted_at: null, created_at: `2026-11-0${n}T00:00:00.000Z`, updated_at: "2026-12-01T00:00:00.000Z", ...over,
  });
  const repo = async (route: Route) => {
    const { BackendRecurringItemRepository } = await import("@/infrastructure/recurring/BackendRecurringItemRepository");
    const calls: Call[] = [];
    const fetcher = (async (url: URL | string, init?: RequestInit) => {
      const u = new URL(String(url));
      const call = { method: init?.method ?? "GET", path: u.pathname + u.search, body: init?.body ? JSON.parse(String(init.body)) : undefined, auth: null };
      calls.push(call);
      const hit = route(call) ?? (u.pathname === "/v1/cards" ? { status: 200, body: { success: true, data: CARDS } } : { status: 404, body: { success: false, error: { code: "recurring_item_not_found" } } });
      return new Response(JSON.stringify(hit.body), { status: hit.status });
    }) as typeof fetch;
    const api = new BackendApiClient("https://api.test", null, null, fetcher);
    return { r: new BackendRecurringItemRepository(api, "acc", new BackendCardDirectory(api, "acc")), calls };
  };

  it("목록: 변경분을 끝까지 받아 지운 항목을 빼고 등록 순서로. 카드 id → 이름, 건너뛴 달을 싣는다", async () => {
    const { r, calls } = await repo((c) => {
      if (c.path === "/v1/recurring-items/changes") return ok({ items: [item(2), item(3, { deleted_at: "2026-12-01T00:00:00Z" })], next_cursor: uuid(3) });
      if (c.path === `/v1/recurring-items/changes?cursor=${uuid(3)}`) return ok({ items: [item(1, { skipped_month: "2026-12" })], next_cursor: null });
      return undefined;
    });
    const list = await r.list();
    expect(list.map((i) => [i.id, i.cardName, i.skippedMonth ?? null])).toEqual([[uuid(1), "삼성카드", "2026-12"], [uuid(2), "삼성카드", null]]);
    expect(calls.filter((c) => c.path.startsWith("/v1/recurring-items")).length).toBe(2);
  });

  it("등록은 웹 id 를 client_id 로, 빈 칸 없이. 고치기는 null 로 지운다. 건너뛴 달 · 없는 항목은 false", async () => {
    const { r, calls } = await repo((c) => (c.method === "POST" || c.path === `/v1/recurring-items/${uuid(5)}` ? ok(item(5)) : undefined));
    const data = { id: uuid(5), kind: "expense" as const, amount: 17000, dayOfMonth: 15, title: "넷플릭스", categoryId: null, paymentMethod: "credit_card", cardName: "삼성카드", createdAt: "t", updatedAt: "t" };
    await r.insert(data);
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ kind: "expense", amount: 17000, day_of_month: 15, title: "넷플릭스", payment_method: "credit_card", owned_card_id: CARD, client_id: uuid(5) });
    expect(await r.update({ ...data, paymentMethod: null, cardName: null })).toBe(true);
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({ kind: "expense", amount: 17000, day_of_month: 15, title: "넷플릭스", category_id: null, payment_method: null, owned_card_id: null });
    expect(await r.skipMonth(uuid(5), "2026-12")).toBe(true);
    expect(calls.filter((c) => c.method === "PATCH").at(-1)?.body).toEqual({ skipped_month: "2026-12" });
    expect(await r.remove(uuid(9))).toBe(false);
  });

  it("카드 등록: 쓰는 카드에 같은 이름이 있으면 보내지 않고, 없으면 한 장 추가(POST)한다", async () => {
    const { BackendCardRepository } = await import("@/infrastructure/card/BackendCardRepository");
    const calls: Call[] = [];
    const api = new BackendApiClient("https://api.test", null, null, (async (url: URL | string, init?: RequestInit) => {
      const u = new URL(String(url));
      calls.push({ method: init?.method ?? "GET", path: u.pathname + u.search, body: init?.body ? JSON.parse(String(init.body)) : undefined, auth: null });
      const data = init?.method === "POST" ? { id: uuid(7), name: "현대카드", payment_method: "check_card", is_active: true } : CARDS;
      return new Response(JSON.stringify({ success: true, data }), { status: 200 });
    }) as typeof fetch);
    const cards = new BackendCardRepository(new BackendCardDirectory(api, "acc"));
    expect(await cards.insert({ id: "x", name: "삼성카드", method: "credit_card", createdAt: "" })).toBe(false);
    expect(await cards.insert({ id: "y", name: "현대카드", method: "check_card", createdAt: "" })).toBe(true);
    expect(calls.filter((c) => c.method === "POST").map((c) => c.body)).toEqual([{ name: "현대카드", payment_method: "check_card" }]);
    expect(calls.some((c) => c.method === "PUT")).toBe(false); // 목록 통째 교체는 쓰지 않는다
  });

  it("「기록할게요」 기록은 고정지출 연결을 싣고, 서버가 그 연결을 거절하면 연결 없이 다시 보낸다", async () => {
    let first = true;
    const { store, calls } = backend((c) => {
      if (c.method !== "POST" || c.path !== "/v1/records") return undefined;
      if ((c.body as Record<string, unknown>).recurring_item_id && first) {
        first = false;
        return fail(400, "recurring_item_link_invalid");
      }
      return ok(wire(9, "2026-12-03"));
    });
    const entry = RecordEntry.create(uuid(1), draft({ paymentMethod: "", cardName: "" }), clock);
    await store.insertMany([entry], new Map([[uuid(1), uuid(50)]]));
    const posts = calls.filter((c) => c.method === "POST" && c.path === "/v1/records").map((c) => (c.body as Record<string, unknown>).recurring_item_id ?? null);
    expect(posts).toEqual([uuid(50), null]);
  });
});
