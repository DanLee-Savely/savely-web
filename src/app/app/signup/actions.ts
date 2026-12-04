"use server";

import { SessionEndedError } from "@/domain/auth/errors";
import { actionSession, clearSession, goToNextStep, loginPath } from "@/app/app/_auth/server";
import { formError, type AuthFormState } from "@/app/app/_auth/formState";
import { redirect } from "next/navigation";

// 가입 단계 저장 — 닉네임 · 필수 동의. 저장한 뒤 서버에 단계를 다시 물어 다음 화면으로 간다
// 서버 액션은 Next 가 출처(Origin)를 검사한다 — 다른 사이트에서 이 폼을 대신 보낼 수 없다

export async function saveNicknameAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return run(form, "/app/signup/nickname", (ctx) => ctx.server.saveNickname.execute(ctx.session.accessToken, String(form.get("nickname") ?? "")));
}

export async function saveConsentsAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const checked = new Set(form.getAll("consent").map(String));
  return run(form, "/app/signup/consent", (ctx) => ctx.server.saveConsents.execute(ctx.session.accessToken, checked));
}

type Ctx = Awaited<ReturnType<typeof actionSession>>;

/** 세션 확보 → 저장 → 다음 단계. redirect 는 try 밖에서 한다(Next 의 redirect 는 예외로 동작한다) */
async function run(form: FormData, path: string, save: (ctx: Ctx) => Promise<void>): Promise<AuthFormState> {
  const next = String(form.get("next") ?? "/app");
  let ctx: Ctx;
  try {
    ctx = await actionSession(`${path}?${new URLSearchParams({ next })}`);
  } catch (e) {
    return rethrowNavigation(e);
  }
  let ended = false;
  try {
    await save(ctx);
  } catch (e) {
    if (!(e instanceof SessionEndedError)) return formError(e);
    ended = true;
  }
  if (ended) {
    await clearSession();
    redirect(loginPath(next, { error: "session_ended" }));
  }
  return goToNextStep(ctx.server, ctx.session, next);
}

/** actionSession 이 던진 redirect 는 그대로 올리고, 경합만 화면 문구로 바꾼다 */
function rethrowNavigation(e: unknown): AuthFormState {
  if (e instanceof Error && "digest" in e) throw e; // NEXT_REDIRECT 등
  return formError(e);
}
