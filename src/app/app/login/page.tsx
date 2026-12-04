import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, AuthMessage } from "@/components/app/auth/AuthCard";
import { LoginButtons } from "@/components/app/auth/LoginButtons";
import { authContent, authErrorMessage } from "@/content/auth.content";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { authServer, readSession } from "@/app/app/_auth/server";

export const metadata: Metadata = { title: authContent.meta.login };

const { login } = authContent;

// /app/login — 소셜 로그인 버튼. 이미 로그인했으면 가려던 곳으로. ?error= · ?notice= 를 한 줄로 알린다
export default async function LoginPage({ searchParams }: PageProps<"/app/login">) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const next = ReturnPath.of(one(q.next)).toString();
  const server = await authServer();
  if (server && (await readSession(server))) redirect(next);

  const notice = one(q.notice);
  return (
    <AuthCard title={login.title} desc={login.desc}>
      <AuthMessage text={notice ? (authContent.notices[notice] ?? null) : null} tone="info" />
      <AuthMessage text={authErrorMessage(one(q.error))} />
      {server && server.providers.length > 0 ? <LoginButtons providers={server.providers} next={next} /> : <AuthMessage text={login.unavailable} tone="info" />}
      <p className="sv-text-support-13 break-keep text-sv-text-3">{login.trialNote}</p>
      <Link href="/app" className="sv-text-label-13 text-sv-text-2 underline-offset-4 hover:underline">
        {login.trialLink}
      </Link>
    </AuthCard>
  );
}
