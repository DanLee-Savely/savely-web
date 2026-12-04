import { CalendarGrid } from "@/components/app/CalendarGrid";
import { DayPanel } from "@/components/app/DayPanel";
import { MonthNav } from "@/components/app/MonthNav";
import { PageHeader } from "@/components/app/PageHeader";
import { SettlePanel } from "@/components/app/settle/SettlePanel";
import { appContent } from "@/content/app.content";
import { settleContent } from "@/content/settle.content";
import { renderRecords } from "@/app/app/_records/server";

// 달력 /app/calendar?month=YYYY-MM&date=YYYY-MM-DD (§4-9). 잘못된 · 미래 month는 이번 달
// 로그인한 계정은 마무리한 날 도장 · 완벽한 주 ★ · 고른 날의 하루 마무리 자리가 붙는다(85-login §11)
export default async function CalendarPage({ searchParams }: PageProps<"/app/calendar">) {
  const { month, date } = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const path = `/app/calendar?${new URLSearchParams({ ...(one(month) ? { month: one(month)! } : {}), ...(one(date) ? { date: one(date)! } : {}) })}`;
  const { c, settle } = await renderRecords(path, async (server) => {
    const c = await server.calendar.execute(one(month), one(date));
    const settle = server.mode === "account" ? await server.settle.calendar.execute(c.month, c.selected.date) : null;
    return { c, settle };
  });
  const marks = settle && { ...settle.marks, legend: settleContent.calendar.legend, perfectLabel: settleContent.calendar.perfectWeek, settledLabel: settleContent.calendar.settled };
  return (
    <>
      <PageHeader title={appContent.calendar.title} actions={<MonthNav base="/app/calendar" year={c.month.year} month={c.month.month} prev={c.month.prev} next={c.month.next} />} />
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <CalendarGrid c={c} marks={marks} />
        <DayPanel
          day={c.selected}
          settle={settle && <SettlePanel key={c.selected.date} date={c.selected.date} today={c.today} state={settle.day} records={c.selected.records} />}
        />
      </div>
    </>
  );
}
