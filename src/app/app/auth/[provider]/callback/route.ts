import { NextResponse, type NextRequest } from "next/server";
import { isAuthProvider, type AuthProvider } from "@/domain/auth/AuthProvider";
import { DomainError } from "@/domain/DomainError";
import type { ProviderCallback } from "@/domain/auth/ports";
import { blocksWeb } from "@/domain/auth/SignupStep";
import { authServer, clearTransaction, ensureDeviceId, loginPath, readTransaction, writeSession } from "@/app/app/_auth/server";

// 로그인이 돌아오는 곳 — 카카오 · 구글은 GET(쿼리), Apple 은 POST(form_post 본문)
// POST 뒤에는 303 으로 보낸다(브라우저가 다음 주소를 GET 으로 연다)

export async function GET(request: NextRequest, ctx: RouteContext<"/app/auth/[provider]/callback">): Promise<NextResponse> {
  const q = request.nextUrl.searchParams;
  return complete(request, (await ctx.params).provider, { state: q.get("state"), code: q.get("code"), idToken: null, error: q.get("error") });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/app/auth/[provider]/callback">): Promise<NextResponse> {
  const form = await request.formData().catch(() => null);
  const field = (name: string) => (typeof form?.get(name) === "string" ? (form?.get(name) as string) : null);
  return complete(request, (await ctx.params).provider, { state: field("state"), code: field("code"), idToken: field("id_token"), error: field("error") });
}

async function complete(request: NextRequest, provider: string, callback: ProviderCallback): Promise<NextResponse> {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url), 303);
  const server = await authServer();
  if (!server || !isAuthProvider(provider)) return go(loginPath("/app", { error: "unavailable" }));
  const transaction = await readTransaction(server);
  await clearTransaction(); // 한 번만 쓴다 — 같은 응답을 다시 보내도 통하지 않게
  try {
    const result = await server.complete.execute({
      provider: provider as AuthProvider,
      callback,
      transaction,
      device: server.device.create(await ensureDeviceId(), request.headers.get("user-agent")),
    });
    await writeSession(server, result.session);
    if (blocksWeb(result.step)) return go(`/app/signup/${result.step}?${new URLSearchParams({ next: result.returnTo })}`);
    return go(result.returnTo);
  } catch (e) {
    const code = e instanceof DomainError ? e.code : "unknown";
    // 로그에는 제공자와 오류 종류만(토큰 · 코드 · 이메일 금지)
    console.error("[auth] LOGIN_FAILED", provider, code, e instanceof DomainError ? e.message.slice(0, 80) : "");
    return go(loginPath(transaction?.returnTo ?? "/app", { error: isCancel(callback) ? "cancelled" : code }));
  }
}

/** 사용자가 제공자 화면에서 닫았다(카카오 · 구글 access_denied, Apple user_cancelled_authorize) */
function isCancel(callback: ProviderCallback): boolean {
  return callback.error === "access_denied" || callback.error === "user_cancelled_authorize";
}
