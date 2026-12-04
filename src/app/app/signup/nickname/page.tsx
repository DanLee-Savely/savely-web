import type { Metadata } from "next";
import { AuthCard } from "@/components/app/auth/AuthCard";
import { NicknameForm } from "@/components/app/auth/NicknameForm";
import { authContent } from "@/content/auth.content";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { requireSession } from "@/app/app/_auth/server";

export const metadata: Metadata = { title: authContent.meta.nickname };

// 가입 1단계 — 닉네임(서버 next_step = nickname). 저장하면 서버에 단계를 다시 물어 다음으로 간다
export default async function NicknamePage({ searchParams }: PageProps<"/app/signup/nickname">) {
  const raw = (await searchParams).next;
  const next = ReturnPath.of(Array.isArray(raw) ? raw[0] : raw).toString();
  await requireSession(`/app/signup/nickname?${new URLSearchParams({ next })}`);
  return (
    <AuthCard title={authContent.nickname.title} desc={authContent.nickname.desc}>
      <NicknameForm next={next} />
    </AuthCard>
  );
}
