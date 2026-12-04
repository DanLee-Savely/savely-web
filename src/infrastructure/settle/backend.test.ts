import { describe, expect, it } from "vitest";
import { AlreadySettledError } from "@/domain/settle/errors";
import { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import { BackendSettlementGateway } from "./BackendSettlementGateway";

// 하루 마무리 · SVX — 백엔드 연결(85-login §11)
type Seen = { url: string; init: RequestInit };
const backend = (status: number, data: unknown, seen: Seen[], error?: { code: string; message: string }) =>
  new BackendSettlementGateway(
    new BackendApiClient("https://api.test", null, null, (async (url: URL | string, init?: RequestInit) => {
      seen.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify(error ? { success: false, error } : { success: true, data }), { status });
    }) as typeof fetch),
    "acc",
  );

describe("BackendSettlementGateway", () => {
  it("마무리: 날짜만 보내고 Idempotency-Key 머리글을 붙인다. 금액 문자열은 숫자로, 완벽한 주는 triggered 일 때만", async () => {
    const seen: Seen[] = [];
    const r = await backend(201, { settlement_date: "2026-12-04", delay_days: 0, day_type: "rewardable", reward: { applied_amount: "70", reason_codes: [] }, week_bonus: { triggered: false, applied_amount: "200" } }, seen).settle("2026-12-04", "k-1");
    const h = new Headers(seen[0].init.headers);
    expect([seen[0].url, seen[0].init.method, h.get("idempotency-key"), h.get("authorization")]).toEqual(["https://api.test/v1/settlements", "POST", "k-1", "Bearer acc"]);
    expect(JSON.parse(String(seen[0].init.body))).toEqual({ settlement_date: "2026-12-04" });
    expect([r.reward, r.weekBonus]).toEqual([70, 0]);
  });

  it("이미 마무리한 날은 AlreadySettledError(서버 문장 그대로)", async () => {
    await expect(backend(409, null, [], { code: "settlement_already_completed", message: "이미 마무리한 날짜예요." }).settle("2026-12-04", "k")).rejects.toEqual(new AlreadySettledError("이미 마무리한 날짜예요."));
  });

  it("달력: 완벽한 주 표기를 그 주 일요일로 바꾼다. 마무리 시각은 사용자 설정에서", async () => {
    const seen: Seen[] = [];
    const m = await backend(200, { settlements: [{ settlement_date: "2026-11-24" }], perfect_weeks: ["2026-W48"] }, seen).month("2026-11-01", "2026-11-30");
    expect(m).toEqual({ settled: ["2026-11-24"], perfectWeekSundays: ["2026-11-29"] });
    expect(seen[0].url).toBe("https://api.test/v1/settlements?from=2026-11-01&to=2026-11-30");
    expect(await backend(200, { settle_reminder_hour: 22, settle_reminder_minute: 30 }, []).gate()).toEqual({ hour: 22, minute: 30 });
  });
});
