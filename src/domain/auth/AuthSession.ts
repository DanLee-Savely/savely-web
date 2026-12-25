// 로그인 세션 — 백엔드가 준 토큰 한 쌍 + 화면이 쓰는 두 가지(닉네임 · 가입 단계를 다 마쳤는가).
// 암호화 쿠키에만 두고 브라우저 JS 로는 내보내지 않는다. 닉네임 · ready 는 서버가 정본이고 이 값은 사본이다 —
// 화면마다 서버에 묻지 않으려고 둔다. 약관 개정으로 동의가 빠지면 쓰기가 consent_required 로 거절되고 그때 ready 를 끈다
export class AuthSession {
  /** access 만료 이 시간 전부터 미리 갱신한다(요청이 서버에 닿는 사이 만료되지 않게) */
  static readonly REFRESH_SKEW_MS = 60 * 1000;

  private constructor(
    readonly accessToken: string,
    readonly refreshToken: string,
    readonly accessExpiresAt: number,
    /** 닉네임 · 필수 동의를 마쳤다 — 기록 화면을 서버 데이터로 연다 */
    readonly ready: boolean,
    readonly nickname: string | null,
  ) {}

  static fromTokens(accessToken: string, refreshToken: string, expiresInSec: number, now: Date, profile: { ready: boolean; nickname: string | null } = { ready: false, nickname: null }): AuthSession {
    return new AuthSession(accessToken, refreshToken, now.getTime() + Math.max(0, expiresInSec) * 1000, profile.ready, profile.nickname);
  }

  /** 토큰만 바꾼다(갱신) — 닉네임 · ready 는 그대로 */
  withTokens(accessToken: string, refreshToken: string, expiresInSec: number, now: Date): AuthSession {
    return new AuthSession(accessToken, refreshToken, now.getTime() + Math.max(0, expiresInSec) * 1000, this.ready, this.nickname);
  }

  withProfile(profile: { ready: boolean; nickname: string | null }): AuthSession {
    return new AuthSession(this.accessToken, this.refreshToken, this.accessExpiresAt, profile.ready, profile.nickname);
  }

  needsRefresh(now: Date): boolean {
    return now.getTime() >= this.accessExpiresAt - AuthSession.REFRESH_SKEW_MS;
  }

  toJSON(): Record<string, string | number | boolean | null> {
    return { a: this.accessToken, r: this.refreshToken, e: this.accessExpiresAt, ok: this.ready, n: this.nickname };
  }

  static fromJSON(value: unknown): AuthSession | null {
    if (typeof value !== "object" || value === null) return null;
    const v = value as Record<string, unknown>;
    if (typeof v.a !== "string" || typeof v.r !== "string" || typeof v.e !== "number") return null;
    if (!v.a || !v.r) return null;
    return new AuthSession(v.a, v.r, v.e, v.ok === true, typeof v.n === "string" && v.n ? v.n : null);
  }
}
