// 소셜 로그인 제공자 — 백엔드 POST /v1/auth/social-login 의 provider 값과 같다
export const AUTH_PROVIDERS = ["kakao", "google", "apple"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export function isAuthProvider(value: string): value is AuthProvider {
  return (AUTH_PROVIDERS as readonly string[]).includes(value);
}
