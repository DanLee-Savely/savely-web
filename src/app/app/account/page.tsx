import type { Metadata } from "next";
import { AuthCard } from "@/components/app/auth/AuthCard";
import { AccountPanel } from "@/components/app/auth/AccountPanel";
import { authContent } from "@/content/auth.content";
import { requireReadyAccount } from "@/app/app/_auth/server";

export const metadata: Metadata = { title: authContent.meta.account };

// /app/account — 가입 단계를 다 마친 계정만. 닉네임 · 연결된 로그인 · 로그아웃 · 계정 삭제
export default async function AccountPage() {
  const { server, session } = await requireReadyAccount("/app/account");
  const me = await server.account.execute(session.accessToken);
  return (
    <AuthCard title={authContent.account.title}>
      <AccountPanel nickname={me.nickname ?? ""} providers={me.authProviders} />
    </AuthCard>
  );
}
