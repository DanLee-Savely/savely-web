import { ProviderLoginFailedError } from "@/domain/auth/errors";
import type { OAuthTransaction } from "@/domain/auth/OAuthTransaction";
import type { OAuthProviderClient, ProviderCallback } from "@/domain/auth/ports";
import { toBase64Url } from "./base64url";

// 소셜 제공자 3종 — 인가 주소 만들기 · 돌아온 값에서 ID 토큰 꺼내기. 서버(Worker)에서만 쓴다
// 돌아오는 주소는 `{사이트 주소}/app/auth/{제공자}/callback` — 각 콘솔에 같은 주소가 등록돼 있어야 한다

const TIMEOUT_MS = 8000;

/** 인가 코드 → 토큰. 실패 원인은 상태 코드 · 오류 이름만(코드 · 토큰 · 비밀은 남기지 않는다) */
async function exchange(fetcher: typeof fetch, url: string, form: Record<string, string>): Promise<string> {
  const response = await fetcher(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8", accept: "application/json" },
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = (await response.json().catch(() => ({}))) as { id_token?: unknown; error?: unknown };
  if (!response.ok || typeof json.id_token !== "string" || !json.id_token) {
    throw new ProviderLoginFailedError(`token_exchange ${response.status} ${typeof json.error === "string" ? json.error : ""}`.trim());
  }
  return json.id_token;
}

function requireCode(callback: ProviderCallback): string {
  if (!callback.code) throw new ProviderLoginFailedError("code_missing");
  return callback.code;
}

/** 카카오 — OpenID Connect(카카오 콘솔 [카카오 로그인] > [OpenID Connect] 켬). client_id 는 REST API 키 = ID 토큰의 aud */
export class KakaoOAuthClient implements OAuthProviderClient {
  readonly provider = "kakao" as const;

  constructor(
    private readonly restApiKey: string,
    private readonly clientSecret: string,
    private readonly redirectUri: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async authorizeUrl(tx: OAuthTransaction): Promise<string> {
    const url = new URL("https://kauth.kakao.com/oauth/authorize");
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: this.restApiKey,
      redirect_uri: this.redirectUri,
      state: tx.state,
      nonce: tx.nonce,
      // 간편로그인 — 저장된 카카오 계정이 있으면 계정 선택 화면(구글 select_account 와 같은 뜻, 대표 2026-12-04).
      // 브라우저에 카카오 로그인이 남아 있고 저장된 계정이 없으면 자동 로그인될 수 있다. 매번 재인증(login)은 쓰지 않는다
      prompt: "select_account",
    }).toString();
    return url.toString();
  }

  async idToken(callback: ProviderCallback): Promise<string> {
    return exchange(this.fetcher, "https://kauth.kakao.com/oauth/token", {
      grant_type: "authorization_code",
      client_id: this.restApiKey,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      code: requireCode(callback),
    });
  }
}

/** 구글 — 인가 코드 + PKCE. 범위는 openid 하나(이름 · 이메일을 받지 않는다). 계정 고르기 화면을 늘 띄운다 */
export class GoogleOAuthClient implements OAuthProviderClient {
  readonly provider = "google" as const;

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
    private readonly redirectUri: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async authorizeUrl(tx: OAuthTransaction): Promise<string> {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "openid",
      state: tx.state,
      nonce: tx.nonce,
      code_challenge: await pkceChallenge(tx.codeVerifier),
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();
    return url.toString();
  }

  async idToken(callback: ProviderCallback, tx: OAuthTransaction): Promise<string> {
    return exchange(this.fetcher, "https://oauth2.googleapis.com/token", {
      grant_type: "authorization_code",
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      code: requireCode(callback),
      code_verifier: tx.codeVerifier,
    });
  }
}

/**
 * Apple — Services ID(com.savely.web). `code id_token` + form_post: Apple 이 ID 토큰을 돌아오는 주소로 바로 POST 한다.
 * 그래서 교환이 없고 비밀 값(.p8)도 필요 없다. 범위는 비운다(이름 · 이메일을 받지 않는다).
 * ⚠ 인가 코드는 백엔드가 웹에서 아직 받지 않는다 — 웹 Apple 가입자는 탈퇴 때 「설정에서 직접 해제」 안내를 받는다.
 * ⚠ Apple 은 localhost 를 돌아오는 주소로 받지 않는다 — 배포된 주소에서만 시험할 수 있다.
 */
export class AppleOAuthClient implements OAuthProviderClient {
  readonly provider = "apple" as const;

  constructor(
    private readonly servicesId: string,
    private readonly redirectUri: string,
  ) {}

  async authorizeUrl(tx: OAuthTransaction): Promise<string> {
    const url = new URL("https://appleid.apple.com/auth/authorize");
    url.search = new URLSearchParams({
      response_type: "code id_token",
      response_mode: "form_post",
      client_id: this.servicesId,
      redirect_uri: this.redirectUri,
      state: tx.state,
      nonce: tx.nonce,
    }).toString();
    return url.toString();
  }

  async idToken(callback: ProviderCallback): Promise<string> {
    if (!callback.idToken) throw new ProviderLoginFailedError("id_token_missing");
    return callback.idToken;
  }
}

/** PKCE S256 — base64url(SHA-256(verifier)) */
async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}
