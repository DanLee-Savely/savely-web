import { AccountRejectedError } from "@/domain/auth/errors";

type Envelope = { success?: boolean; data?: unknown; error?: { code?: string; message?: string } };

/** [headers]: 요청마다 붙일 머리글(하루 마무리의 Idempotency-Key 등). 인증 · 공유 비밀 머리글은 덮어쓰지 못한다 */
export type BackendRequest = { method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; path: string; accessToken?: string; body?: unknown; headers?: Record<string, string> };

/**
 * 백엔드(api.savelyglobal.com) 호출 — 웹 서버(Worker)에서만. 응답 봉투 `{ success, data, error }` 를 벗긴다.
 * 실패는 AccountRejectedError(서버 error.code · 한글 문장 · HTTP 코드) 하나로 올린다 — 무엇으로 바꿀지는 부른 쪽이 정한다.
 *
 * SAFETY: 사용자 IP 는 X-Savely-Client-IP 로 넘기되, 공유 비밀(X-Savely-Edge-Secret)이 함께 있어야 백엔드가 믿는다.
 *   비밀이 없으면 두 헤더를 모두 보내지 않는다(백엔드가 Worker IP 로 요청 제한을 건다).
 *   토큰 · 비밀은 로그에 남기지 않는다.
 */
export class BackendApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly edgeSecret: string | null,
    private readonly clientIp: string | null,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async call<T>(request: BackendRequest): Promise<T> {
    const response = await this.fetcher(new URL(request.path, this.baseUrl), {
      method: request.method,
      headers: this.headers(request),
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      redirect: "manual",
      cache: "no-store",
    });
    const envelope = (await response.json().catch(() => ({}))) as Envelope;
    if (!response.ok || envelope.success === false) {
      throw new AccountRejectedError(envelope.error?.code ?? `http_${response.status}`, envelope.error?.message ?? "", response.status);
    }
    return envelope.data as T;
  }

  private headers(request: BackendRequest): Headers {
    const headers = new Headers({ ...request.headers, accept: "application/json" });
    if (request.body !== undefined) headers.set("content-type", "application/json");
    if (request.accessToken) headers.set("authorization", `Bearer ${request.accessToken}`);
    if (this.edgeSecret) {
      headers.set("x-savely-edge-secret", this.edgeSecret);
      if (this.clientIp) headers.set("x-savely-client-ip", this.clientIp);
    }
    return headers;
  }
}
