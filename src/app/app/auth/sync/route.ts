import type { NextRequest } from "next/server";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { authServer, goToNextStep, loginPath, readSession } from "@/app/app/_auth/server";
import { redirect } from "next/navigation";

// 쿠키의 가입 단계 사본(ready · 닉네임)을 서버 값으로 맞춘다 — 화면은 쿠키를 쓸 수 없어서 여기를 거친다.
// 닉네임 · 동의가 남았으면 그 화면으로, 다 마쳤으면 next 로. 약관 개정으로 동의가 빠졌을 때도 여기로 온다
export async function GET(request: NextRequest): Promise<never> {
  const next = ReturnPath.of(request.nextUrl.searchParams.get("next")).toString();
  const server = await authServer();
  const session = server ? await readSession(server) : null;
  if (!server || !session) redirect(loginPath(next));
  return goToNextStep(server, session, next);
}
