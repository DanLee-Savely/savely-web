import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { PointsView } from "@/components/app/settle/PointsView";
import { settleContent } from "@/content/settle.content";
import { loginPath } from "@/app/app/_auth/server";
import { renderRecords } from "@/app/app/_records/server";

export const metadata: Metadata = { title: settleContent.points.title };

// 리워드 포인트 /app/points — 로그인한 계정만(85-login §11, 앱 지갑 화면). 보여 주기만 한다(원화 환산 · 인출 · 실명인증 진입 없음).
// 열 때마다 서버에 다시 묻는다 — 「확인 중」이던 적립이 풀렸는지는 서버만 안다
export default async function PointsPage() {
  const view = await renderRecords("/app/points", async (server) => (server.mode === "account" ? server.settle.points.execute() : null));
  if (!view) redirect(loginPath("/app/points"));
  return (
    <>
      <PageHeader title={settleContent.points.title} />
      <PointsView view={view} />
    </>
  );
}
