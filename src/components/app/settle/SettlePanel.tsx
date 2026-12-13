"use client";

import { CalendarCheck, CircleAlert, CircleCheck, LoaderCircle, Star, History } from "lucide-react";
import { useEffect } from "react";
import type { SettleDayState, SettleResultView } from "@/application/settle/SettleServices";
import { AppButton } from "@/components/common/AppButton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { appContent } from "@/content/app.content";
import { settleContent, settleFill, settleResultTitle, settleWon } from "@/content/settle.content";
import type { RecordData } from "@/domain/record/RecordEntry";
import { DayReview } from "@/domain/settle/DayReview";
import { useSettleDay } from "@/hooks/useSettleDay";
import { cn } from "@/lib/utils";
import { RecordRow } from "../RecordRow";

const c = settleContent;
const pill = "inline-flex w-fit items-center gap-1.5 rounded-sv-pill px-3 py-1 sv-text-label-13";

type SettlePanelProps = { date: string; today: string; state: SettleDayState; records: RecordData[] };

// 달력의 고른 날 — 하루 마무리 자리(로그인한 계정만, 85-login §11). 앱 기록 탭의 날짜 칸과 같은 규칙:
// 기록이 있으면 「하루 돌아보기」, 없으면 「무기록으로 마무리」. 오늘은 마무리 시각부터. 마무리한 날은 「마무리 완료」만
export function SettlePanel({ date, today, state, records }: SettlePanelProps) {
  const flow = useSettleDay(date);
  const hasRecords = records.length > 0;
  return (
    <div className="flex flex-col gap-3">
      <StatusPill state={state} hasRecords={hasRecords} />
      {state.kind === "beforeGate" &&
        (hasRecords ? (
          <p className="sv-text-support-13 break-keep text-sv-text-2">{settleFill(c.calendar.beforeGate, { time: state.gate })}</p>
        ) : (
          <AppButton variant="outline" disabled className="w-full">
            {settleFill(c.calendar.noSpendBeforeGate, { time: state.gate })}
          </AppButton>
        ))}
      {state.kind === "blocked" && <p className="sv-text-support-13 break-keep text-sv-text-3">{state.message}</p>}
      {state.kind === "open" && (
        <AppButton className="w-full" onClick={flow.open}>
          <CalendarCheck aria-hidden className="size-4" />
          {hasRecords ? c.calendar.review : c.calendar.noSpend}
        </AppButton>
      )}
      {state.kind === "open" && (
        <ReviewDialog open={flow.reviewing} onClose={flow.close} date={date} today={today} records={records} state={state} busy={flow.busy} error={flow.error} onConfirm={flow.confirm} />
      )}
      <ResultDialog result={flow.result} onClose={flow.closeResult} />
      <InlineToast text={flow.toast} onDone={flow.clearToast} />
    </div>
  );
}

function StatusPill({ state, hasRecords }: { state: SettleDayState; hasRecords: boolean }) {
  if (state.kind === "future") return null;
  if (state.kind === "settled")
    return (
      <span className={cn(pill, "bg-sv-accent-tint text-sv-accent")}>
        <CircleCheck aria-hidden className="size-4" />
        {c.calendar.settled}
      </span>
    );
  return <span className={cn(pill, "bg-sv-surface-2 text-sv-text-2")}>{hasRecords ? c.calendar.open : c.calendar.noRecords}</span>;
}

type ReviewDialogProps = {
  open: boolean;
  onClose: () => void;
  date: string;
  today: string;
  records: RecordData[];
  state: Extract<SettleDayState, { kind: "open" }>;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
};

/** 하루 돌아보기 — 수입 · 지출 → 왜 썼나요 → 그때 기분 → 무엇으로 냈나 → 기록 → 마무리 버튼(앱 시트와 같은 순서) */
function ReviewDialog({ open, onClose, date, today, records, state, busy, error, onConfirm }: ReviewDialogProps) {
  const isToday = date === today;
  const title = isToday ? c.review.titleToday : settleFill(c.review.titleFor, { M: Number(date.slice(5, 7)), D: Number(date.slice(8)) });
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={!busy} className="block max-h-[88vh] max-w-130 overflow-y-auto rounded-[20px] border border-sv-border-2 bg-sv-surface p-7 ring-0 sm:max-w-130">
        <DialogTitle className="sv-text-title-section-20 text-sv-text">{title}</DialogTitle>
        <ReviewBody records={records} emptyText={isToday ? c.review.emptyToday : c.review.emptyPast} />
        {error && (
          <p role="alert" className="mt-5 flex items-start gap-1.5 sv-text-support-13 break-keep text-sv-danger">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
        <SettleButton state={state} busy={busy} onConfirm={onConfirm} />
      </DialogContent>
    </Dialog>
  );
}

function ReviewBody({ records, emptyText }: { records: RecordData[]; emptyText: string }) {
  const r = DayReview.of(records);
  const { reasons, feelings, paymentMethods } = appContent;
  const chip = (key: string, text: string) => (
    <span key={key} className="rounded-sv-pill border border-sv-border-2 px-3 py-1.5 sv-text-label-13 text-sv-text-2">
      {text}
    </span>
  );
  return (
    <div className="mt-5 flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-2">
        {([[c.review.income, r.income], [c.review.expense, r.expense]] as const).map(([label, value]) => (
          <div key={label} className="rounded-sv-md bg-sv-surface-2 px-4 py-3">
            <dt className="sv-text-support-13 text-sv-text-3">{label}</dt>
            <dd className="mt-1 sv-text-mono-15 text-sv-text">
              {settleWon(value)}
              {appContent.form.won}
            </dd>
          </div>
        ))}
      </dl>
      {r.count === 0 ? (
        <p className="sv-text-body-15 text-sv-text-2">{emptyText}</p>
      ) : (
        <>
          {r.reasons.length > 0 && (
            <Section title={c.review.reasons}>{r.reasons.map((t) => chip(t.key, settleFill(c.review.tally, { name: reasons[t.key], n: t.count, amount: settleWon(t.sum) })))}</Section>
          )}
          <Section title={c.review.feelings}>
            {r.feelings.length ? (
              r.feelings.map((t) => chip(t.key, settleFill(c.review.tally, { name: feelings[t.key], n: t.count, amount: settleWon(t.sum) })))
            ) : (
              <p className="sv-text-support-13 break-keep text-sv-text-3">{c.review.feelingsEmpty}</p>
            )}
          </Section>
          {r.payments.length > 0 && (
            <Section title={c.review.payments}>
              {r.payments.map((p) => chip(`${p.card}|${p.method}`, `${p.card ?? (p.method ? paymentMethods[p.method] : c.review.paymentNone)} ${settleWon(p.sum)}${appContent.form.won}`))}
            </Section>
          )}
          <div>
            <p className="sv-text-label-15 text-sv-text">
              {settleFill(c.review.records, { n: r.count })} <span className="ml-1 sv-text-support-13 text-sv-text-3">{c.review.recordsHint}</span>
            </p>
            <ul className="mt-2 border-t border-sv-border-2">
              {records.map((rec) => (
                <RecordRow key={rec.id} record={rec} compact />
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="sv-text-label-15 text-sv-text">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** 맨 아래 버튼: 보상이 있으면 「마무리하기」 + 예상 보상(완벽한 주면 「마무리하고 완벽한 주 받기」), 없으면 「마무리하기 · 보상 없음」 + 이유 */
function SettleButton({ state, busy, onConfirm }: { state: Extract<SettleDayState, { kind: "open" }>; busy: boolean; onConfirm: () => void }) {
  const expected = state.preview.expectedReward + state.preview.expectedWeekBonus;
  const reason = state.outcome && c.noRewardReason[state.outcome];
  const label = expected === 0 ? c.button.noReward : state.preview.expectedWeekBonus > 0 ? c.button.weekBonus : c.button.settle;
  return (
    <div className="mt-6 flex flex-col gap-2">
      <AppButton size="l" variant={expected === 0 ? "secondary" : "primary"} disabled={busy} onClick={onConfirm} className="w-full disabled:opacity-60">
        {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
        {busy ? c.button.busy : label}
        {!busy && expected > 0 && <span className="rounded-sv-pill bg-sv-on-accent/15 px-2.5 py-0.5 sv-text-label-13">{settleFill(c.button.expected, { n: settleWon(expected) })}</span>}
      </AppButton>
      {expected === 0 && reason && <p className="text-center sv-text-support-13 text-sv-text-3">{reason}</p>}
    </div>
  );
}

/** 보상이 붙은 마무리 — 가운데 창(앱 보상 팝업). 연속 일수를 모르면 그 칸을 숨긴다 */
function ResultDialog({ result, onClose }: { result: SettleResultView | null; onClose: () => void }) {
  const r = result;
  const Icon = r && r.weekBonus > 0 ? Star : r?.outcome === "late" ? History : CircleCheck;
  return (
    <Dialog open={!!r} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="block max-w-100 rounded-[20px] border border-sv-border-2 bg-sv-surface p-7 text-center ring-0 sm:max-w-100">
        {r && (
          <>
            <Icon aria-hidden className="mx-auto size-11 text-sv-accent" />
            <DialogTitle className="mt-3 sv-text-title-section-20 text-sv-text">{settleResultTitle(r)}</DialogTitle>
            <p className="mt-4 sv-text-amount-44 text-sv-accent">
              {settleFill(c.result.amount, { n: settleWon(r.total) })}
              <span className="ml-1.5 sv-text-label-15 text-sv-text-2">{c.result.unit}</span>
            </p>
            {r.weekBonus > 0 && <p className="mt-1 sv-text-support-13 text-sv-text-3">{settleFill(c.result.breakdown, { daily: settleWon(r.dailyPoints), week: settleWon(r.weekBonus) })}</p>}
            {r.outcome !== "late" && r.progress && (
              <div className="mt-5 grid grid-cols-2 rounded-sv-md bg-sv-surface-2 py-3.5">
                <Stat label={c.result.streak} value={settleFill(c.result.streakValue, { n: r.progress.streak })} />
                <Stat label={c.result.week} value={r.progress.weekDays >= 7 ? c.result.weekDone : settleFill(c.result.weekValue, { n: r.progress.weekDays })} accent />
              </div>
            )}
            <AppButton className="mt-6 w-full" onClick={onClose}>
              {c.result.ok}
            </AppButton>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="sv-text-caption-11 text-sv-text-3">{label}</span>
      <span className={cn("sv-text-label-15", accent ? "text-sv-accent" : "text-sv-text")}>{value}</span>
    </div>
  );
}

/** 보상이 없는 마무리의 한 줄 — 화면 아래 가운데에 4초(공용 알림과 같은 모양) */
function InlineToast({ text, onDone }: { text: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [text, onDone]);
  if (!text) return null;
  return (
    <p role="status" className="fixed bottom-10 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2.5 rounded-sv-pill bg-sv-text px-5 py-3 sv-text-label-15 text-sv-surface shadow-sv-float">
      <CircleCheck aria-hidden className="size-5 shrink-0 text-sv-accent" />
      {text}
    </p>
  );
}
