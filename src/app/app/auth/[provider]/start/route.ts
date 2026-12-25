import { NextResponse, type NextRequest } from "next/server";
import { isAuthProvider } from "@/domain/auth/AuthProvider";
import { authServer, loginPath, writeTransaction } from "@/app/app/_auth/server";

// 로그인 시작 — 시작 기록(state · nonce · PKCE)을 봉인 쿠키에 두고 제공자 화면으로 보낸다
export async function GET(request: NextRequest, ctx: RouteContext<"/app/auth/[provider]/start">): Promise<NextResponse> {
  const { provider } = await ctx.params;
  const next = request.nextUrl.searchParams.get("next");
  const server = await authServer();
  if (!server || !isAuthProvider(provider) || !server.providers.includes(provider)) {
    return NextResponse.redirect(new URL(loginPath(next ?? "/app", { error: "unavailable" }), request.url));
  }
  const { url, transaction } = await server.start.execute({ provider, returnTo: next });
  await writeTransaction(server, transaction);
  return NextResponse.redirect(url);
}
