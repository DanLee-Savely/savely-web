import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ConsentRequiredError, SessionEndedError } from "@/domain/auth/errors";
import { type AssistantServer, createAssistantServer, createRecordsServer, type RecordAccount, type RecordsServer } from "@/infrastructure/container";
import { actionSession, authServer, clearSession, loginPath, optionalReadyAccount, readSession, syncPath } from "@/app/app/_auth/server";

// 기록 화면 · 액션이 어느 저장소를 쓸지 고른다(85-login 5-2).
// 로그인했으면 그 계정의 서버 기록, 아니면 공개 체험판(D1). 로그인했는데 가입 단계가 남았으면 그 화면으로 보낸다

const clientIp = async (): Promise<string | null> => (await headers()).get("cf-connecting-ip");

/**
 * 화면(서버 컴포넌트)용. [path] 는 돌아올 주소 — 갱신 · 가입 단계를 거친 뒤 여기로 온다.
 * 서버가 토큰을 거절하거나(SessionEndedError) 동의가 빠졌으면(ConsentRequiredError) /app/auth/sync 가 다시 판단한다 —
 * 화면 렌더링 중에는 쿠키를 고칠 수 없어서 라우트 핸들러로 넘긴다
 */
export async function renderRecords<T>(path: string, run: (server: RecordsServer) => Promise<T>): Promise<T> {
  const account = await optionalReadyAccount(path);
  const server = await createRecordsServer(account && { accessToken: account.session.accessToken, clientIp: await clientIp() });
  try {
    return await run(server);
  } catch (e) {
    if (e instanceof SessionEndedError || e instanceof ConsentRequiredError) redirect(syncPath(path));
    throw e;
  }
}

/** 세션 끝 · 동의 빠짐 — 액션의 오류 처리(catch)가 삼키지 말고 그대로 올려야 하는 것 */
export function isAccountSignal(e: unknown): boolean {
  return e instanceof SessionEndedError || e instanceof ConsentRequiredError;
}

/**
 * 서버 액션용 계정. 로그인했으면 토큰을 (필요하면 갱신해) 넘기고, 아니면 null(체험판).
 * 닉네임 · 필수 동의가 남았으면 쓰지 않고 그 화면으로 보낸다(서버도 동의 없는 쓰기를 막는다)
 */
async function actionAccount(path: string): Promise<RecordAccount | null> {
  const auth = await authServer();
  if (!auth || !(await readSession(auth))) return null;
  const { session } = await actionSession(path);
  if (!session.ready) redirect(syncPath(path));
  return { accessToken: session.accessToken, clientIp: await clientIp() };
}

/** [run] 이 던진 세션 끝 · 동의 빠짐을 화면 이동으로 바꾼다 */
async function guarded<T>(path: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof SessionEndedError) {
      await clearSession();
      redirect(loginPath(path, { error: "session_ended" }));
    }
    if (e instanceof ConsentRequiredError) redirect(syncPath(path));
    throw e;
  }
}

/** 기록 쓰기 액션: 로그인했으면 그 계정의 서버 기록, 아니면 체험판 */
export async function actRecords<T>(path: string, run: (server: RecordsServer) => Promise<T>): Promise<T> {
  const server = await createRecordsServer(await actionAccount(path));
  return guarded(path, () => run(server));
}

/** 대화로 기록하기 액션: 로그인했으면 그 계정의 서버 기록 · 등록 카드, 아니면 체험판 */
export async function actAssistant<T>(path: string, run: (server: AssistantServer) => Promise<T>): Promise<T> {
  const server = await createAssistantServer(await actionAccount(path));
  return guarded(path, () => run(server));
}
