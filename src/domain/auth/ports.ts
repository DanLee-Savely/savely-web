import type { AuthProvider } from "./AuthProvider";
import type { ConsentCode } from "./ConsentItem";
import type { OAuthTransaction } from "./OAuthTransaction";

/**
 * 쿠키 봉인 — 암호화 + 위조 검사. [purpose] 는 쿠키 이름이다(세션 쿠키 값을 로그인 기록 쿠키에 바꿔 넣지 못하게 묶는다).
 * 못 열면 null(위조 · 다른 키 · 옛 형식) — 부른 쪽은 「없는 것」으로 다룬다.
 */
export interface CookieSealer {
  seal(purpose: string, value: unknown): Promise<string>;
  open(purpose: string, sealed: string): Promise<unknown | null>;
}

/** 제공자에서 돌아온 값(GET 쿼리 · Apple 은 form_post 본문) */
export type ProviderCallback = { state: string | null; code: string | null; idToken: string | null; error: string | null };

/** 소셜 제공자 하나 — 인가 주소를 만들고, 돌아온 값에서 ID 토큰을 꺼낸다. 서버(Worker)에서만 쓴다 */
export interface OAuthProviderClient {
  readonly provider: AuthProvider;
  authorizeUrl(transaction: OAuthTransaction): Promise<string>;
  /** 실패하면 ProviderLoginFailedError */
  idToken(callback: ProviderCallback, transaction: OAuthTransaction): Promise<string>;
}

/** 백엔드가 준 토큰과 다음 단계 */
export type BackendLogin = { accessToken: string; refreshToken: string; expiresInSec: number; nextStep: string | null; nickname: string | null };

export type AccountProfile = { nickname: string | null; onboardingCompletedAt: string | null; authProviders: string[] };

export type ConsentState = { allRequiredGranted: boolean; granted: Partial<Record<ConsentCode, boolean>> };

/** 웹 기기 정보 — 백엔드 DeviceInfoSchema(strict). 키를 늘리면 로그인 전체가 400 이다 */
export type WebDeviceInfo = { device_id: string; platform: "web"; os_version: string; app_version: string };

/**
 * 백엔드 계정 API. 웹 서버(Worker)만 부른다 — 브라우저는 백엔드를 직접 부르지 않는다(통합 가이드 3절).
 * 서버가 거절하면 AccountRejectedError, refresh 경합은 SessionContestedError, 세션 끝은 SessionEndedError.
 */
export interface AccountGateway {
  socialLogin(input: { provider: AuthProvider; idToken: string; nonce: string; device: WebDeviceInfo }): Promise<BackendLogin>;
  refresh(input: { refreshToken: string; deviceId: string }): Promise<BackendLogin>;
  logout(input: { accessToken: string; deviceId: string }): Promise<void>;
  profile(accessToken: string): Promise<AccountProfile>;
  consents(accessToken: string): Promise<ConsentState>;
  saveNickname(accessToken: string, nickname: string): Promise<void>;
  saveConsents(accessToken: string, granted: Record<ConsentCode, boolean>): Promise<void>;
  /** true 면 사용자가 Apple 설정에서 직접 연결을 해제해야 한다 */
  closeAccount(accessToken: string): Promise<{ appleManualUnlinkRequired: boolean }>;
}
