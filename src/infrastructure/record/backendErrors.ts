import { AccountRejectedError, ConsentRequiredError, SessionEndedError } from "@/domain/auth/errors";
import { DailyRecordLimitError, InvalidRecordError, RecordLockedError, RecordNotFoundError } from "@/domain/record/errors";
import { AlreadySettledError } from "@/domain/settle/errors";
import type { BackendApiClient, BackendRequest } from "@/infrastructure/auth/BackendApiClient";

/**
 * 로그인한 계정으로 백엔드를 부르고, 서버 오류 코드를 웹 도메인 오류로 바꾼다(한 곳에서만).
 * 모르는 코드는 AccountRejectedError 그대로 — 화면이 「저장하지 못했어요」로 보여 준다
 */
export async function callAsAccount<T>(api: BackendApiClient, request: BackendRequest): Promise<T> {
  try {
    return await api.call<T>(request);
  } catch (e) {
    throw e instanceof AccountRejectedError ? translate(e) : e;
  }
}

const BY_CODE: Record<string, (e: AccountRejectedError) => Error> = {
  // 접속 토큰이 거절됐다(만료 직후 · 탈퇴 · 정지) — 다시 로그인
  unauthorized: () => new SessionEndedError(),
  account_revoked: () => new SessionEndedError(),
  consent_required: () => new ConsentRequiredError(),
  record_not_found: () => new RecordNotFoundError(),
  settled_record_locked: () => new RecordLockedError(),
  daily_record_limit_exceeded: () => new DailyRecordLimitError(),
  // 서버 기록 창(30일 · 미래 불가) 밖. 웹 폼은 미래만 막아서 30일 넘은 날짜는 여기서 걸린다
  invalid_record_date: () => new InvalidRecordError({ date: "DATE_OUT_OF_WINDOW" }),
  category_kind_mismatch: () => new InvalidRecordError({ categoryId: "INVALID_CATEGORY" }),
  category_not_found: () => new InvalidRecordError({ categoryId: "INVALID_CATEGORY" }),
  owned_card_not_allowed: () => new InvalidRecordError({ cardName: "INVALID_OPTION" }),
  // 이미 마무리한 날 — 다른 기기에서 마무리했거나 다시 눌렀다. 실패가 아니다
  settlement_already_completed: (e) => new AlreadySettledError(e.userMessage),
};

function translate(e: AccountRejectedError): Error {
  const make = BY_CODE[e.code];
  if (make) return make(e);
  // 경로의 id 가 UUID 가 아니면 Nest 가 400 으로 막는다 — 없는 기록과 같다
  if (e.status === 401) return new SessionEndedError();
  return e;
}
