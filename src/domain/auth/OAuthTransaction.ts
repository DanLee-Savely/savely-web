import type { AuthProvider } from "./AuthProvider";
import { isAuthProvider } from "./AuthProvider";
import { LoginExpiredError, LoginStateMismatchError } from "./errors";
import { ReturnPath } from "./ReturnPath";

/** 예측할 수 없는 난수 문자열(base64url). 구현은 infrastructure(WebCrypto) */
export interface RandomSource {
  token(bytes: number): string;
}

/** 로그인 한 번의 시작 기록 — 암호화 쿠키에 10분 동안 둔다. 돌아올 때 state · nonce 를 대조한다 */
export class OAuthTransaction {
  /** 제공자 화면에서 오래 머무를 수 있다(카카오 계정 로그인 · 2단계 인증). 그보다 길면 다시 시작한다 */
  static readonly TTL_MS = 10 * 60 * 1000;

  private constructor(
    readonly provider: AuthProvider,
    /** 로그인 CSRF 방지 — 제공자가 그대로 돌려준다 */
    readonly state: string,
    /** ID 토큰 재전송 방지 — 토큰의 nonce 클레임에 들어가고, 서버가 대조한다(웹은 필수) */
    readonly nonce: string,
    /** PKCE(구글). 인가 코드를 가로채도 이 값 없이는 바꿀 수 없다 */
    readonly codeVerifier: string,
    readonly returnTo: string,
    readonly startedAt: number,
  ) {}

  static start(provider: AuthProvider, random: RandomSource, now: Date, returnTo: string | null): OAuthTransaction {
    return new OAuthTransaction(provider, random.token(24), random.token(32), random.token(48), ReturnPath.of(returnTo).toString(), now.getTime());
  }

  /** 돌아온 응답이 이 시작 기록과 짝인지. 아니면 오류를 던진다 */
  verify(provider: AuthProvider, state: string | null, now: Date): void {
    if (now.getTime() - this.startedAt > OAuthTransaction.TTL_MS) throw new LoginExpiredError();
    if (provider !== this.provider || !state || !timingSafeEqual(state, this.state)) throw new LoginStateMismatchError();
  }

  toJSON(): Record<string, string | number> {
    return { p: this.provider, s: this.state, n: this.nonce, v: this.codeVerifier, r: this.returnTo, t: this.startedAt };
  }

  /** 쿠키에서 되살린다. 모양이 틀리면 null(위조 · 옛 형식) */
  static fromJSON(value: unknown): OAuthTransaction | null {
    if (typeof value !== "object" || value === null) return null;
    const v = value as Record<string, unknown>;
    const strings = [v.p, v.s, v.n, v.v, v.r].every((x) => typeof x === "string" && x.length > 0);
    if (!strings || typeof v.t !== "number" || !isAuthProvider(v.p as string)) return null;
    return new OAuthTransaction(v.p as AuthProvider, v.s as string, v.n as string, v.v as string, ReturnPath.of(v.r as string).toString(), v.t);
  }
}

/** 길이가 같으면 끝까지 비교한다 — 어디서 달라지는지 시간으로 새지 않게 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
