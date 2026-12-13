import { describe, expect, it } from "vitest";
import { AccountRejectedError, ProviderLoginFailedError, SessionContestedError, SessionEndedError } from "@/domain/auth/errors";
import { OAuthTransaction } from "@/domain/auth/OAuthTransaction";
import { AesGcmCookieSealer } from "./AesGcmCookieSealer";
import { BackendAccountGateway } from "./BackendAccountGateway";
import { BackendApiClient } from "./BackendApiClient";
import { toBase64Url } from "./base64url";
import { AppleOAuthClient, GoogleOAuthClient, KakaoOAuthClient } from "./oauthClients";
import { WebDeviceInfoFactory } from "./WebDeviceInfoFactory";

const KEY = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
const OTHER_KEY = btoa(String.fromCharCode(...new Uint8Array(32).fill(9)));

describe("AesGcmCookieSealer — 세션 쿠키 봉인", () => {
  it("봉인한 값을 그대로 연다", async () => {
    const s = new AesGcmCookieSealer(KEY);
    const sealed = await s.seal("__Host-sv_session", { a: "acc", r: "ref", e: 1 });
    expect(sealed.startsWith("v1.")).toBe(true);
    expect(sealed).not.toContain("ref");
    expect(await s.open("__Host-sv_session", sealed)).toEqual({ a: "acc", r: "ref", e: 1 });
  });
  it("한 글자라도 바뀌면 · 다른 쿠키 이름이면 · 다른 키면 열리지 않는다", async () => {
    const s = new AesGcmCookieSealer(KEY);
    const sealed = await s.seal("__Host-sv_session", { a: "acc" });
    const tampered = sealed.slice(0, -2) + (sealed.endsWith("A") ? "BB" : "AA");
    expect(await s.open("__Host-sv_session", tampered)).toBeNull();
    expect(await s.open("__Host-sv_oauth", sealed)).toBeNull();
    expect(await new AesGcmCookieSealer(OTHER_KEY).open("__Host-sv_session", sealed)).toBeNull();
    expect(await s.open("__Host-sv_session", "garbage")).toBeNull();
  });
  it("키가 32바이트가 아니면 쓰지 않는다", async () => {
    await expect(new AesGcmCookieSealer(btoa("short")).seal("x", 1)).rejects.toThrow();
  });
});

type Seen = { url: string; init: RequestInit };
const fakeFetch = (status: number, body: unknown, seen: Seen[]) =>
  (async (url: URL | string, init?: RequestInit) => {
    seen.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;

describe("BackendApiClient · BackendAccountGateway", () => {
  it("공유 비밀이 있으면 사용자 IP 를 함께 넘긴다. 없으면 둘 다 보내지 않는다", async () => {
    const seen: Seen[] = [];
    await new BackendApiClient("https://api.test", "s".repeat(32), "1.2.3.4", fakeFetch(200, { success: true, data: {} }, seen)).call({ method: "GET", path: "/v1/x", accessToken: "acc" });
    await new BackendApiClient("https://api.test", null, "1.2.3.4", fakeFetch(200, { success: true, data: {} }, seen)).call({ method: "GET", path: "/v1/x" });
    const [withSecret, without] = seen.map((s) => new Headers(s.init.headers));
    expect(withSecret.get("x-savely-edge-secret")).toBe("s".repeat(32));
    expect(withSecret.get("x-savely-client-ip")).toBe("1.2.3.4");
    expect(withSecret.get("authorization")).toBe("Bearer acc");
    expect(without.get("x-savely-edge-secret")).toBeNull();
    expect(without.get("x-savely-client-ip")).toBeNull();
  });

  it("social-login 은 nonce 와 웹 기기 정보만 보낸다(인가 코드 없음)", async () => {
    const seen: Seen[] = [];
    const gw = new BackendAccountGateway(
      new BackendApiClient("https://api.test", null, null, fakeFetch(200, { success: true, data: { access_token: "a", refresh_token: "r", expires_in: 900, next_step: "consent", user: { nickname: "단단" } } }, seen)),
    );
    const device = { device_id: "d", platform: "web" as const, os_version: "macOS", app_version: "0.1.0" };
    const r = await gw.socialLogin({ provider: "google", idToken: "id", nonce: "n".repeat(43), device });
    expect(JSON.parse(String(seen[0].init.body))).toEqual({ provider: "google", id_token: "id", nonce: "n".repeat(43), device_info: device });
    expect(r).toEqual({ accessToken: "a", refreshToken: "r", expiresInSec: 900, nextStep: "consent", nickname: "단단" });
  });

  it("갱신 경합은 SessionContested, 무효 · 폐기는 SessionEnded, 그 밖은 서버 문장 그대로", async () => {
    const gw = (status: number, code: string) =>
      new BackendAccountGateway(new BackendApiClient("https://api.test", null, null, fakeFetch(status, { success: false, error: { code, message: "서버 문장" } }, [])));
    await expect(gw(401, "refresh_token_superseded").refresh({ refreshToken: "r", deviceId: "d" })).rejects.toThrow(SessionContestedError);
    await expect(gw(401, "refresh_token_invalid").refresh({ refreshToken: "r", deviceId: "d" })).rejects.toThrow(SessionEndedError);
    await expect(gw(401, "unauthorized").profile("a")).rejects.toThrow(SessionEndedError);
    const rejected = gw(400, "invalid_nickname").saveNickname("a", "세이블리");
    await expect(rejected).rejects.toThrow(AccountRejectedError);
    await expect(rejected).rejects.toMatchObject({ userMessage: "서버 문장" });
  });

  it("탈퇴 응답의 Apple 수동 해제 표시를 그대로 옮긴다", async () => {
    const gw = new BackendAccountGateway(new BackendApiClient("https://api.test", null, null, fakeFetch(200, { success: true, data: { closed: true, apple_manual_unlink_required: true } }, [])));
    expect(await gw.closeAccount("a")).toEqual({ appleManualUnlinkRequired: true });
  });
});

describe("소셜 제공자", () => {
  const tx = OAuthTransaction.start("google", { token: (b) => "v".repeat(b) }, new Date(), "/app");
  const params = (url: string) => new URL(url).searchParams;

  it("카카오 — state · nonce 를 싣고, 코드를 REST 키 · 클라이언트 시크릿으로 바꾼다", async () => {
    const seen: Seen[] = [];
    const kakao = new KakaoOAuthClient("rest", "secret", "https://www.test/app/auth/kakao/callback", fakeFetch(200, { id_token: "kid" }, seen));
    const p = params(await kakao.authorizeUrl(tx));
    expect([p.get("client_id"), p.get("state"), p.get("nonce"), p.get("response_type"), p.get("prompt")]).toEqual(["rest", tx.state, tx.nonce, "code", "select_account"]);
    expect(await kakao.idToken({ state: tx.state, code: "c", idToken: null, error: null })).toBe("kid");
    const form = new URLSearchParams(String(seen[0].init.body));
    expect([form.get("client_secret"), form.get("code"), form.get("grant_type")]).toEqual(["secret", "c", "authorization_code"]);
  });

  it("구글 — PKCE S256(검증값의 SHA-256), 범위는 openid 하나, 교환에 검증값을 보낸다", async () => {
    const seen: Seen[] = [];
    const google = new GoogleOAuthClient("cid", "csec", "https://www.test/app/auth/google/callback", fakeFetch(200, { id_token: "gid" }, seen));
    const p = params(await google.authorizeUrl(tx));
    const expected = toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tx.codeVerifier))));
    expect([p.get("code_challenge"), p.get("code_challenge_method"), p.get("scope"), p.get("nonce")]).toEqual([expected, "S256", "openid", tx.nonce]);
    expect(await google.idToken({ state: tx.state, code: "c", idToken: null, error: null }, tx)).toBe("gid");
    expect(new URLSearchParams(String(seen[0].init.body)).get("code_verifier")).toBe(tx.codeVerifier);
  });

  it("교환이 실패하면 ProviderLoginFailed(토큰 없음 포함)", async () => {
    const kakao = new KakaoOAuthClient("rest", "secret", "https://www.test/cb", fakeFetch(401, { error: "invalid_client" }, []));
    await expect(kakao.idToken({ state: "s", code: "c", idToken: null, error: null })).rejects.toThrow(ProviderLoginFailedError);
    const noToken = new KakaoOAuthClient("rest", "secret", "https://www.test/cb", fakeFetch(200, { access_token: "x" }, []));
    await expect(noToken.idToken({ state: "s", code: "c", idToken: null, error: null })).rejects.toThrow(ProviderLoginFailedError);
  });

  it("Apple — code id_token + form_post, 범위 없음. 본문의 ID 토큰을 그대로 쓴다", async () => {
    const apple = new AppleOAuthClient("com.savely.web", "https://www.test/app/auth/apple/callback");
    const p = params(await apple.authorizeUrl(tx));
    expect([p.get("response_type"), p.get("response_mode"), p.get("client_id"), p.get("scope")]).toEqual(["code id_token", "form_post", "com.savely.web", null]);
    expect(await apple.idToken({ state: "s", code: "c", idToken: "aid", error: null })).toBe("aid");
    await expect(apple.idToken({ state: "s", code: "c", idToken: null, error: null })).rejects.toThrow(ProviderLoginFailedError);
  });
});

describe("WebDeviceInfoFactory — 서버 DeviceInfoSchema 에 맞는 모양", () => {
  it("OS 이름만(20자 이내), platform web, 키는 정확히 넷", () => {
    const d = new WebDeviceInfoFactory("0.1.0").create("d", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36");
    expect(d).toEqual({ device_id: "d", platform: "web", os_version: "macOS", app_version: "0.1.0" });
    expect(new WebDeviceInfoFactory("0.1.0").create("d", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)").os_version).toBe("iOS");
    expect(new WebDeviceInfoFactory("0.1.0").create("d", null).os_version).toBe("web");
  });
});
