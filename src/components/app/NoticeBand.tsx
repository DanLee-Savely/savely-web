import { CircleAlert, CircleCheck } from "lucide-react";
import { appContent, fill } from "@/content/app.content";

// N1 공개 체험 안내 띠 — /app 모든 화면 위 (70-mvp-records §1-4).
// 로그인했으면 체험판 경고 대신 「내 계정 기록 · 앱과 함께 보인다」를 알린다(85-login 5-2)
export function NoticeBand({ account }: { account: { nickname: string | null } | null }) {
  if (account) {
    return (
      <p role="note" className="flex items-center gap-2.5 rounded-sv-md bg-sv-accent-tint px-4 py-3 sv-text-support-13 text-sv-text">
        <CircleCheck aria-hidden className="size-4 shrink-0 text-sv-accent" />
        {account.nickname ? fill(appContent.noticeSignedIn, { nickname: account.nickname }) : appContent.noticeSignedInNoName}
      </p>
    );
  }
  return (
    <p role="note" className="flex items-center gap-2.5 rounded-sv-md bg-[var(--sv-warning-tint)] px-4 py-3 sv-text-support-13 text-sv-text">
      <CircleAlert aria-hidden className="size-4 shrink-0 text-[var(--sv-warning)]" />
      {appContent.notice}
    </p>
  );
}
