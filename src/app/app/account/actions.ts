"use server";

import { redirect } from "next/navigation";
import { SessionEndedError } from "@/domain/auth/errors";
import { actionSession, authServer, clearSession, currentDeviceId, loginPath, readSession } from "@/app/app/_auth/server";
import { formError, type AuthFormState } from "@/app/app/_auth/formState";
import { authContent } from "@/content/auth.content";

/** 로그아웃 — 서버의 이 기기 세션을 끝내고 쿠키를 지운다. 서버에 못 알려도 쿠키는 지운다 */
export async function logoutAction(): Promise<void> {
  const server = await authServer();
  const session = server ? await readSession(server) : null;
  if (server && session) await server.logout.execute(session, await currentDeviceId());
  await clearSession();
  redirect("/app");
}

/** 계정 삭제 — 확인란을 켜야 한다. 서버가 Apple 연결을 끊지 못한 계정이면 로그인 화면이 직접 해제 방법을 안내한다 */
export async function closeAccountAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  if (form.get("confirm") !== "yes") return { error: authContent.account.closeMissing };
  let ctx: Awaited<ReturnType<typeof actionSession>>;
  try {
    ctx = await actionSession("/app/account");
  } catch (e) {
    if (e instanceof Error && "digest" in e) throw e; // NEXT_REDIRECT
    return formError(e);
  }
  let notice: "closed" | "closed_apple" | null = null;
  try {
    const result = await ctx.server.close.execute(ctx.session.accessToken);
    notice = result.appleManualUnlinkRequired ? "closed_apple" : "closed";
  } catch (e) {
    if (!(e instanceof SessionEndedError)) return formError(e);
  }
  await clearSession();
  redirect(notice ? `/app/login?${new URLSearchParams({ notice })}` : loginPath("/app/account", { error: "session_ended" }));
}
