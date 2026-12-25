import { NicknameEmptyError, NicknameTooLongError } from "@/domain/auth/Nickname";
import { RequiredConsentMissingError } from "@/domain/auth/ConsentItem";
import { AccountRejectedError, SessionContestedError } from "@/domain/auth/errors";
import { authContent } from "@/content/auth.content";

/** 서버 액션 결과 — 실패하면 화면에 보여 줄 한 줄 */
export type AuthFormState = { error: string | null };

export const IDLE: AuthFormState = { error: null };

/** 도메인 오류 → 화면 문구. 서버가 거절하면 서버의 한글 문장을 그대로 쓴다(금칙어 닉네임 등) */
export function formError(e: unknown): AuthFormState {
  if (e instanceof NicknameEmptyError) return { error: authContent.nickname.empty };
  if (e instanceof NicknameTooLongError) return { error: authContent.nickname.tooLong };
  if (e instanceof RequiredConsentMissingError) return { error: authContent.consent.missing };
  if (e instanceof SessionContestedError) return { error: authContent.common.retry };
  if (e instanceof AccountRejectedError) return { error: e.userMessage || authContent.common.failed };
  console.error("[auth] FORM_FAILED", e instanceof Error ? e.name : "unknown");
  return { error: authContent.common.failed };
}
