import { DomainError } from "@/domain/DomainError";

// 로그인 · 세션 오류. 메시지에 토큰 · 코드 · 이메일을 넣지 않는다

/** 돌아온 state 가 시작할 때 만든 값과 다르다 — 다른 브라우저 · 다른 시도에서 온 응답(로그인 CSRF) */
export class LoginStateMismatchError extends DomainError {
  readonly code = "login_state_mismatch";
}

/** 로그인을 시작한 지 너무 오래됐거나 시작 기록(쿠키)이 없다 */
export class LoginExpiredError extends DomainError {
  readonly code = "login_expired";
}

/** 제공자가 ID 토큰을 주지 않았다(사용자 취소 · 설정 오류 · 교환 실패). 원인은 서버 로그에만 남긴다 */
export class ProviderLoginFailedError extends DomainError {
  readonly code = "provider_login_failed";
  constructor(readonly reason: string) {
    super(reason);
  }
}

/** 세션이 끝났다 — 다시 로그인해야 한다(refresh 무효 · 폐기 · 계정 정지) */
export class SessionEndedError extends DomainError {
  readonly code = "session_ended";
}

/**
 * 필수 동의가 빠졌다(서버 `consent_required` — 약관 개정 등). 쓰기만 막힌다.
 * 화면은 쿠키의 가입 단계 사본을 다시 맞춰(/app/auth/sync) 동의 화면으로 보낸다.
 */
export class ConsentRequiredError extends DomainError {
  readonly code = "consent_required";
}

/**
 * 다른 탭 · 요청이 같은 refresh 토큰으로 먼저 갱신했다(서버 `refresh_token_superseded`).
 * 탈취가 아니라 경합이다 — 세션을 지우지 말고, 브라우저가 최신 쿠키로 한 번 다시 요청하게 한다.
 */
export class SessionContestedError extends DomainError {
  readonly code = "session_contested";
}

/**
 * 서버가 거절했다. [code] 는 서버 `error.code`(rejoin_blocked · account_revoked · invalid_nickname …),
 * [message] 는 서버가 준 한글 문장 그대로 — 화면에 보여 준다.
 */
export class AccountRejectedError extends DomainError {
  constructor(
    readonly code: string,
    readonly userMessage: string,
    readonly status: number,
  ) {
    super(code);
  }
}
