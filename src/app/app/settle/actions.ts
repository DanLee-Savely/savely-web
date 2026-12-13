"use server";

import type { SettleResultView } from "@/application/settle/SettleServices";
import { AccountRejectedError } from "@/domain/auth/errors";
import { AlreadySettledError, SettleNotOpenError } from "@/domain/settle/errors";
import { ensureDeviceId } from "@/app/app/_auth/server";
import { actRecords, isAccountSignal } from "@/app/app/_records/server";

// 하루 마무리 Server Action (85-login §11). 포인트가 생기는 유일한 경로 — 서버가 발행하고 웹은 결과만 받는다.
// 중복 방지 번호는 이 브라우저의 기기 ID 와 날짜로 정해진다(앱과 같은 계산) — 응답을 못 받고 다시 눌러도 처음 결과가 돌아온다

export type SettleResponse =
  | { ok: true; result: SettleResultView }
  /** already: 이미 마무리한 날(다른 기기에서 했거나 다시 눌렀다) — 실패가 아니다. message 는 서버 문장 또는 화면 문구 키 */
  | { ok: false; already: boolean; message: string | null; code: "ALREADY" | "NOT_OPEN" | "SERVER" | "FAILED" };

export async function settleDayAction(date: string): Promise<SettleResponse> {
  if (typeof date !== "string") return { ok: false, already: false, message: null, code: "NOT_OPEN" };
  return actRecords(`/app/calendar?date=${encodeURIComponent(date)}`, async (server): Promise<SettleResponse> => {
    if (server.mode !== "account") return { ok: false, already: false, message: null, code: "NOT_OPEN" };
    try {
      return { ok: true, result: await server.settle.day.execute(date, await ensureDeviceId()) };
    } catch (e) {
      if (isAccountSignal(e)) throw e;
      if (e instanceof AlreadySettledError) return { ok: false, already: true, message: e.userMessage || null, code: "ALREADY" };
      if (e instanceof SettleNotOpenError) return { ok: false, already: false, message: null, code: "NOT_OPEN" };
      // 서버가 이유를 한글로 준다(가입 전 날짜 · 잠시 후 등) — 지우지 않고 그대로 보여 준다
      if (e instanceof AccountRejectedError && e.userMessage) return { ok: false, already: false, message: e.userMessage, code: "SERVER" };
      console.error("[settle] SETTLE_FAILED", e instanceof Error ? e.name : typeof e);
      return { ok: false, already: false, message: null, code: "FAILED" };
    }
  });
}
