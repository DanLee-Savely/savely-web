import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthSession } from "@/domain/auth/AuthSession";
import { SessionEndedError } from "@/domain/auth/errors";
import { OAuthTransaction } from "@/domain/auth/OAuthTransaction";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { blocksWeb } from "@/domain/auth/SignupStep";
import { clock, createAuthServer, type AuthServer } from "@/infrastructure/container";

// 로그인 쿠키 3종 — 서버(Worker)에서만 읽고 쓴다. container.ts 는 브라우저 코드도 가져다 써서 쿠키 처리를 여기 둔다
// SAFETY: 모두 HttpOnly · Secure · __Host-(도메인 · 경로 고정 — 형제 서브도메인이 같은 이름으로 덮어쓸 수 없다)
//   세션 · 로그인 기록은 AES-GCM 으로 봉인한다(AesGcmCookieSealer). 토큰은 브라우저 JS 로 내려가지 않는다

const SESSION_COOKIE = "__Host-sv_session";
const TRANSACTION_COOKIE = "__Host-sv_oauth";
const DEVICE_COOKIE = "__Host-sv_device";

/** refresh 토큰 수명(14일)과 같다 — 그보다 오래 두어도 서버가 받지 않는다 */
const SESSION_MAX_AGE = 14 * 24 * 60 * 60;
/** 브라우저가 허용하는 최대(400일). 같은 브라우저는 같은 기기로 보인다 */
const DEVICE_MAX_AGE = 400 * 24 * 60 * 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** 이 요청의 사이트 주소 — 로그인이 돌아오는 주소를 만든다(콘솔에 등록한 주소만 제공자가 받는다) */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost";
  const local = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  return `${h.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
}

/** 로그인 서버. 설정(세션 키 · 백엔드 주소)이 없는 배포면 null */
export async function authServer(): Promise<AuthServer | null> {
  const h = await headers();
  return createAuthServer({ origin: await requestOrigin(), clientIp: h.get("cf-connecting-ip") });
}

export async function readSession(server: AuthServer): Promise<AuthSession | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  return raw ? AuthSession.fromJSON(await server.sealer.open(SESSION_COOKIE, raw)) : null;
}

/** 라우트 핸들러 · 서버 액션에서만 부른다(화면 렌더링 중에는 쿠키를 쓸 수 없다) */
export async function writeSession(server: AuthServer, session: AuthSession): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, await server.sealer.seal(SESSION_COOKIE, session.toJSON()), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/", secure: true, httpOnly: true });
}

export async function readTransaction(server: AuthServer): Promise<OAuthTransaction | null> {
  const raw = (await cookies()).get(TRANSACTION_COOKIE)?.value;
  return raw ? OAuthTransaction.fromJSON(await server.sealer.open(TRANSACTION_COOKIE, raw)) : null;
}

/**
 * 로그인 기록(state · nonce · PKCE). SameSite=None — Apple 은 다른 사이트에서 POST 로 돌아와서(form_post)
 * Lax 쿠키가 실리지 않는다. 봉인돼 있고 10분 뒤 사라지며, 한 번 쓰면 지운다.
 */
export async function writeTransaction(server: AuthServer, tx: OAuthTransaction): Promise<void> {
  (await cookies()).set(TRANSACTION_COOKIE, await server.sealer.seal(TRANSACTION_COOKIE, tx.toJSON()), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: OAuthTransaction.TTL_MS / 1000,
  });
}

export async function clearTransaction(): Promise<void> {
  (await cookies()).delete({ name: TRANSACTION_COOKIE, path: "/", secure: true, httpOnly: true, sameSite: "none" });
}

/** 이 브라우저의 기기 ID(UUID v4). 없으면 만든다 — 라우트 핸들러 · 서버 액션에서만 부른다 */
export async function ensureDeviceId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(DEVICE_COOKIE)?.value;
  if (existing && UUID.test(existing)) return existing;
  const id = crypto.randomUUID();
  jar.set(DEVICE_COOKIE, id, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: DEVICE_MAX_AGE });
  return id;
}

/** 이미 있는 기기 ID(로그아웃 · 갱신). 없으면 빈 문자열 — 서버가 거절해도 쿠키는 지운다 */
export async function currentDeviceId(): Promise<string> {
  const id = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  return UUID.test(id) ? id : "";
}

export function loginPath(next: string, extra: Record<string, string> = {}): string {
  return `/app/login?${new URLSearchParams({ next: ReturnPath.of(next).toString(), ...extra })}`;
}

/**
 * 로그인해야 보이는 화면에서 부른다. 세션이 없으면 로그인으로, 접속 토큰이 곧 만료되면 갱신 경로를 거쳐 돌아온다.
 * 화면 렌더링 중에는 새 토큰을 쿠키에 쓸 수 없어서 갱신은 라우트 핸들러(/app/auth/refresh)가 맡는다.
 */
export async function requireSession(path: string): Promise<{ server: AuthServer; session: AuthSession }> {
  const server = await authServer();
  if (!server) redirect(loginPath(path));
  const session = await readSession(server);
  if (!session) redirect(loginPath(path));
  if (session.needsRefresh(clock.now())) redirect(`/app/auth/refresh?${new URLSearchParams({ next: ReturnPath.of(path).toString() })}`);
  return { server, session };
}

/**
 * 가입 단계를 다 마친 계정만 들어오는 화면(계정 · 로그인한 기록 화면).
 * 쿠키의 ready 가 꺼져 있으면 /app/auth/sync 가 서버에 단계를 다시 물어 쿠키를 고치고, 닉네임 · 동의 화면이나 이 화면으로 보낸다.
 */
export async function requireReadyAccount(path: string): Promise<{ server: AuthServer; session: AuthSession }> {
  const ctx = await requireSession(path);
  if (!ctx.session.ready) redirect(syncPath(path));
  return ctx;
}

/**
 * 기록 화면용 — 로그인했으면 그 계정(가입 단계를 마친), 아니면 null(공개 체험판).
 * 로그인했는데 갱신 · 가입 단계가 남았으면 그쪽으로 보낸다.
 */
export async function optionalReadyAccount(path: string): Promise<{ server: AuthServer; session: AuthSession } | null> {
  const server = await authServer();
  if (!server) return null;
  const session = await readSession(server);
  if (!session) return null;
  return requireReadyAccount(path);
}

/** 쿠키의 가입 단계 사본을 서버 값으로 다시 맞추는 경로(쿠키는 라우트 핸들러 · 서버 액션에서만 쓸 수 있다) */
export function syncPath(next: string): string {
  return `/app/auth/sync?${new URLSearchParams({ next: ReturnPath.of(next).toString() })}`;
}

/**
 * 서버 액션용 세션. 접속 토큰이 곧 만료되면 여기서 갱신해 쿠키에 쓴다(액션은 쿠키를 쓸 수 있다).
 * 세션이 끝났으면 로그인으로. 경합(SessionContestedError)은 그대로 던진다 — 액션이 「다시 시도」를 보여 준다.
 */
export async function actionSession(path: string): Promise<{ server: AuthServer; session: AuthSession }> {
  const server = await authServer();
  if (!server) redirect(loginPath(path));
  const session = await readSession(server);
  if (!session) redirect(loginPath(path));
  let result: Awaited<ReturnType<AuthServer["refresh"]["execute"]>>;
  try {
    result = await server.refresh.execute(session, await currentDeviceId());
  } catch (e) {
    if (!(e instanceof SessionEndedError)) throw e;
    await clearSession();
    redirect(loginPath(path, { error: "session_ended" }));
  }
  if (result.refreshed) await writeSession(server, result.session);
  return { server, session: result.session };
}

/**
 * 서버에 가입 단계를 다시 물어 쿠키의 사본(ready · 닉네임)을 고치고 다음 화면으로 보낸다(다 마쳤으면 [returnTo]).
 * 라우트 핸들러 · 서버 액션에서만 부른다.
 */
export async function goToNextStep(server: AuthServer, session: AuthSession, returnTo: string): Promise<never> {
  const { step, nickname } = await stepOrLogin(server, session.accessToken, returnTo);
  await writeSession(server, session.withProfile({ ready: !blocksWeb(step), nickname }));
  redirect(blocksWeb(step) ? signupPath(step, returnTo) : ReturnPath.of(returnTo).toString());
}

export function signupPath(step: "nickname" | "consent", returnTo: string): string {
  return `/app/signup/${step}?${new URLSearchParams({ next: ReturnPath.of(returnTo).toString() })}`;
}

/** 단계 판정 중 접속 토큰이 거절되면(탈퇴 · 정지 · 폐기) 로그인으로 */
async function stepOrLogin(server: AuthServer, accessToken: string, path: string): Promise<Awaited<ReturnType<AuthServer["step"]["execute"]>>> {
  try {
    return await server.step.execute(accessToken);
  } catch (e) {
    if (e instanceof SessionEndedError) {
      await clearSession().catch(() => undefined); // 화면 렌더링 중이면 못 지운다 — 로그인 화면이 다시 판단한다
      redirect(loginPath(path, { error: "session_ended" }));
    }
    throw e;
  }
}
