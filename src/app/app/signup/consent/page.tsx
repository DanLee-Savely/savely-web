import type { Metadata } from "next";
import { AuthCard } from "@/components/app/auth/AuthCard";
import { ConsentForm } from "@/components/app/auth/ConsentForm";
import { authContent } from "@/content/auth.content";
import { ReturnPath } from "@/domain/auth/ReturnPath";
import { requireSession } from "@/app/app/_auth/server";

export const metadata: Metadata = { title: authContent.meta.consent };

// 가입 2단계 — 필수 동의(서버 next_step = consent). 약관 버전이 오르면 쓰던 사람도 여기로 다시 온다
export default async function ConsentPage({ searchParams }: PageProps<"/app/signup/consent">) {
  const raw = (await searchParams).next;
  const next = ReturnPath.of(Array.isArray(raw) ? raw[0] : raw).toString();
  await requireSession(`/app/signup/consent?${new URLSearchParams({ next })}`);
  return (
    <AuthCard title={authContent.consent.title} desc={authContent.consent.desc}>
      <ConsentForm next={next} />
    </AuthCard>
  );
}
