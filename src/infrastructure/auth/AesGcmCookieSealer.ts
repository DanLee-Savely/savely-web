import type { CookieSealer } from "@/domain/auth/ports";
import { fromBase64Url, toBase64Url } from "./base64url";

// 쿠키 값 암호화 — AES-256-GCM, 키는 Worker 비밀 값 SESSION_SECRET(base64 32바이트).
// 형식 `v1.<iv>.<암호문>`. 쿠키 이름을 AAD 로 묶어, 한 쿠키의 값을 다른 쿠키에 옮겨 넣으면 열리지 않는다
// SAFETY: 세션 쿠키에는 refresh 토큰(14일)이 든다. 브라우저에서 읽을 수 없어야 하고(HttpOnly), 디스크에 남은
//   쿠키 파일에서도 그대로 쓸 수 없어야 한다(암호화). 키를 바꾸면 모든 세션이 끊긴다(다시 로그인)
export class AesGcmCookieSealer implements CookieSealer {
  private static readonly VERSION = "v1";
  private keyPromise: Promise<CryptoKey> | null = null;

  constructor(private readonly secretBase64: string) {}

  async seal(purpose: string, value: unknown): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(value));
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: this.aad(purpose) }, await this.key(), plain);
    return `${AesGcmCookieSealer.VERSION}.${toBase64Url(iv)}.${toBase64Url(new Uint8Array(cipher))}`;
  }

  async open(purpose: string, sealed: string): Promise<unknown | null> {
    const [version, iv, body] = sealed.split(".");
    if (version !== AesGcmCookieSealer.VERSION || !iv || !body) return null;
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64Url(iv), additionalData: this.aad(purpose) }, await this.key(), fromBase64Url(body));
      return JSON.parse(new TextDecoder().decode(plain)) as unknown;
    } catch {
      return null; // 위조 · 다른 키 · 깨진 값
    }
  }

  private aad(purpose: string): Uint8Array<ArrayBuffer> {
    return new TextEncoder().encode(`savely-cookie:${purpose}`);
  }

  private key(): Promise<CryptoKey> {
    this.keyPromise ??= (async () => {
      const raw = fromBase64Url(this.secretBase64.trim().replace(/=+$/, ""));
      if (raw.length !== 32) throw new Error("SESSION_SECRET 는 base64 32바이트여야 해요");
      return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
    })();
    return this.keyPromise;
  }
}
