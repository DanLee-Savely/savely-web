import { NextResponse, type NextRequest } from "next/server";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { SessionContestedError, SessionEndedError } from "@/domain/auth/errors";
import { authServer, clearSession, currentDeviceId, loginPath, readSession, writeSession } from "@/app/app/_auth/server";

// 접속 토큰 갱신 — 화면 렌더링 중에는 쿠키를 쓸 수 없어서, 만료가 가까우면 화면이 여기로 보냈다가 돌아온다(requireSession)
// 탭 여러 개가 동시에 오면 하나만 이긴다. 진 쪽(superseded)은 세션을 지우지 않고 그대로 돌아간다 — 브라우저는 이미
// 이긴 쪽이 쓴 새 쿠키를 갖고 있어서 다시 열면 통과한다(백엔드 통합 가이드 「갱신」)
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = ReturnPath.of(request.nextUrl.searchParams.get("next")).toString();
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const server = await authServer();
  const session = server ? await readSession(server) : null;
  if (!server || !session) return go(loginPath(next));
  try {
    const { session: fresh } = await server.refresh.execute(session, await currentDeviceId());
    await writeSession(server, fresh);
    return go(next);
  } catch (e) {
    if (e instanceof SessionContestedError) return go(next);
    if (e instanceof SessionEndedError) {
      await clearSession();
      return go(loginPath(next, { error: "session_ended" }));
    }
    console.error("[auth] REFRESH_FAILED", e instanceof Error ? e.name : "unknown");
    return go(loginPath(next, { error: "unknown" }));
  }
}
