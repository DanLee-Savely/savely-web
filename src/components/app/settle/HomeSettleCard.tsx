import { CalendarCheck, Flame } from "lucide-react";
import Link from "next/link";
import type { HomeSettleView } from "@/application/settle/SettleServices";
import { AppButton } from "@/components/common/AppButton";
import { settleContent, settleFill } from "@/content/settle.content";
import { cn } from "@/lib/utils";

const h = settleContent.home;

/**
 * 홈 맨 위 — 오늘 마무리 상태 · 연속 달성 · 「마무리하러 가기」(로그인한 계정만, 85-login §11, 앱 홈 히어로의 상태 줄).
 * 마무리 시각이 지났고 아직이면 버튼이 오늘을 고른 달력으로 간다. 마무리했으면 다음 마무리 시각을 알린다
 */
export function HomeSettleCard({ s, today, todayCount }: { s: HomeSettleView; today: string; todayCount: number }) {
  const status = s.todaySettled ? h.settled : s.gateOpen ? h.due : todayCount ? h.recording : h.empty;
  const streak = s.streak && (s.streak.current > 0 ? settleFill(h.streak, { n: s.streak.current }) : s.todaySettled ? null : h.streakStart);
  const sub = s.todaySettled ? settleFill(h.next, { time: s.gate }) : s.gateOpen && !todayCount ? h.emptyDue : null;
  return (
    <section className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-sv-lg border border-sv-border-2 bg-sv-surface px-6 py-5">
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-2 sv-text-label-15 text-sv-text">
          <span aria-hidden className={cn("size-2.5 rounded-full", s.todaySettled ? "bg-sv-accent" : s.gateOpen ? "bg-[var(--sv-warning)]" : "bg-sv-border")} />
          {status}
        </p>
        {(streak || sub) && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 sv-text-support-13 text-sv-text-2">
            {streak && (
              <span className="inline-flex items-center gap-1">
                <Flame aria-hidden className="size-4 text-sv-accent" />
                {streak}
              </span>
            )}
            {sub && <span>{sub}</span>}
          </p>
        )}
      </div>
      {!s.todaySettled && s.gateOpen && (
        <AppButton asChild>
          <Link href={`/app/calendar?date=${today}`}>
            <CalendarCheck aria-hidden className="size-4" />
            {h.cta}
          </Link>
        </AppButton>
      )}
    </section>
  );
}
