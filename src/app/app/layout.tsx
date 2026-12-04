import type { Metadata } from "next";
import { Suspense } from "react";
import { AppSidebar } from "@/components/app/AppSidebar";
import { AssistantProvider } from "@/components/app/assistant/AssistantProvider";
import { AssistantRoot } from "@/components/app/assistant/AssistantRoot";
import { NoticeBand } from "@/components/app/NoticeBand";
import { Toast } from "@/components/app/Toast";
import { appContent } from "@/content/app.content";
import { RecordDate } from "@/domain/record/RecordDate";
import { clock } from "@/infrastructure/container";
import { authServer, readSession } from "./_auth/server";

// /app 기록 체험판 (70-mvp-records). 공개 쓰기 화면이라 검색에서 뺀다(M12). 매 요청 D1을 읽는다
// 탭 아이콘: 소개 사이트의 아이콘 파일(src/app/home/icon.png)을 함께 쓴다 — 그 파일은 /home 아래 화면에만 저절로 붙고,
// 맨 위 주소(/favicon.ico · /icon.png)는 이 Worker로 오지 않아(라우트는 /home* · /app*뿐) /app에는 직접 알려 줘야 한다
export const metadata: Metadata = { title: appContent.meta.title, robots: { index: false, follow: false }, icons: { icon: "/home/icon.png" } };
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  // 로그인 상태는 쿠키만 본다(서버에 묻지 않는다) — 사이드바의 「로그인」 · 「내 계정」을 고른다
  const server = await authServer();
  const session = server ? await readSession(server) : null;
  const account = !server ? "off" : session ? "in" : "out";
  return (
    // 대화로 기록하기(80-record-assistant): 패널 상태를 화면 전체가 함께 쓴다 — 홈 · 폼의 버튼도 같은 패널을 연다. 「오늘」은 서버가 한국 날짜로 정한다
    <AssistantProvider today={RecordDate.today(clock)}>
      <div className="flex min-h-screen flex-col bg-sv-bg lg:flex-row">
        <AppSidebar account={account} />
        <main className="min-w-0 flex-1 px-5 py-7 lg:px-10">
          <NoticeBand account={session && { nickname: session.nickname }} />
          {children}
        </main>
        <Suspense>
          <Toast />
          {/* 떠 있는 버튼 + 오른쪽 패널 */}
          <AssistantRoot />
        </Suspense>
      </div>
    </AssistantProvider>
  );
}
