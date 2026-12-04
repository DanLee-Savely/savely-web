// 로그인 세션 — 백엔드가 준 토큰 한 쌍. 암호화 쿠키에만 두고 브라우저 JS 로는 내보내지 않는다
export class AuthSession {
  /** access 만료 이 시간 전부터 미리 갱신한다(요청이 서버에 닿는 사이 만료되지 않게) */
  static readonly REFRESH_SKEW_MS = 60 * 1000;

  private constructor(
    readonly accessToken: string,
    readonly refreshToken: string,
    readonly accessExpiresAt: number,
  ) {}

  static fromTokens(accessToken: string, refreshToken: string, expiresInSec: number, now: Date): AuthSession {
    return new AuthSession(accessToken, refreshToken, now.getTime() + Math.max(0, expiresInSec) * 1000);
  }

  needsRefresh(now: Date): boolean {
    return now.getTime() >= this.accessExpiresAt - AuthSession.REFRESH_SKEW_MS;
  }

  toJSON(): Record<string, string | number> {
    return { a: this.accessToken, r: this.refreshToken, e: this.accessExpiresAt };
  }

  static fromJSON(value: unknown): AuthSession | null {
    if (typeof value !== "object" || value === null) return null;
    const v = value as Record<string, unknown>;
    if (typeof v.a !== "string" || typeof v.r !== "string" || typeof v.e !== "number") return null;
    if (!v.a || !v.r) return null;
    return new AuthSession(v.a, v.r, v.e);
  }
}
