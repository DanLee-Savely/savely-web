import { DomainError } from "@/domain/DomainError";

// 동의 항목 — 서버 user_consent.type · 앱 ConsentType 과 같은 문자열. 바꾸면 이미 받은 동의가 다른 항목으로 읽힌다
// 필수와 선택은 화면에서 나눈다. 선택 동의가 가입 조건처럼 보이면 동의를 받은 게 아니라 받아낸 것이다
export const REQUIRED_CONSENTS = ["TERMS_OF_SERVICE", "PRIVACY_POLICY", "AGE_14_OVER"] as const;
export const OPTIONAL_CONSENTS = ["MARKETING", "RESEARCH", "DATA_ANALYTICS"] as const;

export type ConsentCode = (typeof REQUIRED_CONSENTS)[number] | (typeof OPTIONAL_CONSENTS)[number];

/** 필수 항목 중 하나라도 동의하지 않았다 */
export class RequiredConsentMissingError extends DomainError {
  readonly code = "required_consent_missing";
}

export function isConsentCode(value: string): value is ConsentCode {
  return (REQUIRED_CONSENTS as readonly string[]).includes(value) || (OPTIONAL_CONSENTS as readonly string[]).includes(value);
}
