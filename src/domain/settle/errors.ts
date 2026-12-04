import { DomainError } from "../DomainError";

/** 이미 마무리한 날이다(서버 settlement_already_completed) — 실패가 아니다. 그날을 마무리 완료로 보여 준다 */
export class AlreadySettledError extends DomainError {
  readonly code = "ALREADY_SETTLED";

  constructor(readonly userMessage: string) {
    super();
  }
}

/** 마무리할 수 없는 날(미래 · 가입 전 · 아직 마무리 시각 전) */
export class SettleNotOpenError extends DomainError {
  readonly code = "SETTLE_NOT_OPEN";
}
