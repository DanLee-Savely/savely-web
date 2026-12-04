import { CalendarCheck, CircleAlert, Coins, History, MinusCircle, Play, Star } from "lucide-react";
import type { LedgerRow, LedgerTitle, PointsView as View } from "@/application/settle/SettleServices";
import { settleContent, settleFill, settleWon } from "@/content/settle.content";
import { cn } from "@/lib/utils";
import { DashCard } from "../DashCard";

const p = settleContent.points;
const ICONS: Record<LedgerTitle, typeof Coins> = {
  daily: CalendarCheck,
  late: History,
  noSpend: CalendarCheck,
  weekBonus: Star,
  ad: Play,
  earn: Coins,
  reversal: MinusCircle,
  adjust: Coins,
  expire: MinusCircle,
  spend: MinusCircle,
};
const monthDay = (iso: string): string => {
  const d = new Date(iso);
  const [m, day] = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).format(d).split("/");
  return `${m}/${day}`;
};

// 리워드 포인트 화면 본문 — 잔액 · 이번 달 한도 · 최근 내역(앱 wallet_screen.dart 와 같은 구성). 숫자는 모두 서버 값
export function PointsView({ view }: { view: View }) {
  const b = view.balance;
  const ratio = b.monthlyCap > 0 ? Math.min(1, b.monthlyEarned / b.monthlyCap) : 0;
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_420px]">
      <div className="flex flex-col gap-5">
        <section className="rounded-sv-lg border border-sv-border-2 bg-sv-surface p-7">
          <p className="sv-text-support-13 text-sv-text-2">{p.total}</p>
          <p className="mt-2 sv-text-amount-44 text-sv-text">
            {settleWon(b.total)}
            <span className="ml-1.5 sv-text-label-15 text-sv-text-2">{settleContent.result.unit}</span>
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-2">
            {([[p.available, b.available], [p.pending, b.pending]] as const).map(([label, value]) => (
              <div key={label} className="rounded-sv-md bg-sv-surface-2 px-4 py-3">
                <dt className="sv-text-support-13 text-sv-text-3">{label}</dt>
                <dd className="mt-1 sv-text-mono-15 text-sv-text">{settleWon(value)}</dd>
              </div>
            ))}
          </dl>
          {b.held > 0 && <p className="mt-4 sv-text-support-13 break-keep text-sv-text-3">{settleFill(p.held, { n: settleWon(b.held) })}</p>}
        </section>
        <DashCard title={p.monthTitle}>
          <div className="flex items-center justify-between sv-text-support-13 text-sv-text-2">
            <span>{p.monthLabel}</span>
            <span className="sv-text-mono-13 text-sv-text">
              {settleWon(b.monthlyEarned)} / {settleWon(b.monthlyCap)}
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-sv-pill bg-sv-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={b.monthlyCap} aria-valuenow={b.monthlyEarned}>
            <div className="h-full rounded-sv-pill bg-sv-accent" style={{ width: `${ratio * 100}%` }} />
          </div>
        </DashCard>
      </div>
      <DashCard title={p.ledgerTitle}>
        {view.ledger === null ? (
          <Empty icon={CircleAlert} text={p.failed} />
        ) : view.ledger.length === 0 ? (
          <Empty icon={Coins} text={p.empty} />
        ) : (
          <ul>
            {view.ledger.map((row) => (
              <LedgerItem key={row.id} row={row} />
            ))}
          </ul>
        )}
      </DashCard>
    </div>
  );
}

function LedgerItem({ row }: { row: LedgerRow }) {
  const Icon = ICONS[row.title];
  return (
    <li className={cn("flex items-center gap-3 border-b border-sv-border-2 py-3 last:border-b-0", !row.countsInBalance && "opacity-50")}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sv-surface-2">
        <Icon aria-hidden className="size-4 text-sv-text-2" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="sv-text-label-15 text-sv-text">{p.titles[row.title]}</p>
        <p className="sv-text-support-13 text-sv-text-3">
          {monthDay(row.createdAt)} · {p.states[row.state]}
        </p>
      </div>
      <span className={cn("sv-text-mono-15", row.amount < 0 ? "text-sv-text-2" : "text-sv-accent", row.state === "voided" && "line-through")}>
        {row.amount < 0 ? "−" : "+"}
        {settleWon(Math.abs(row.amount))}
      </span>
    </li>
  );
}

function Empty({ icon: Icon, text }: { icon: typeof Coins; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <Icon aria-hidden className="size-6 text-sv-text-3" />
      <p className="sv-text-body-15 text-sv-text-2">{text}</p>
    </div>
  );
}
