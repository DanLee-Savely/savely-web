import { Inbox } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { MonthRecordList } from "@/application/record/ListMonthRecordsService";
import { CreateRecordButton } from "@/components/app/CreateRecordButton";
import { MonthNav } from "@/components/app/MonthNav";
import { PageHeader } from "@/components/app/PageHeader";
import { Pagination } from "@/components/app/Pagination";
import { RecordRow } from "@/components/app/RecordRow";
import { StateMessage } from "@/components/app/StateMessage";
import { AppButton } from "@/components/common/AppButton";
import { appContent, fill } from "@/content/app.content";
import type { RecordData } from "@/domain/record/RecordEntry";
import { renderRecords } from "@/app/app/_records/server";

const { list } = appContent;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

// 목록 /app/records
// 체험판: ?page=N (§4-1). 잘못된 page는 1페이지, 마지막보다 크면 마지막 페이지로 이동
// 로그인한 계정: ?month=YYYY-MM&show=N (85-login 5-2). 앱처럼 달 단위, 50건씩 「더 보기」
export default async function RecordsPage({ searchParams }: PageProps<"/app/records">) {
  const q = await searchParams;
  const view = await renderRecords("/app/records", async (server) =>
    server.mode === "account" ? { kind: "month" as const, r: await server.months.execute(one(q.month), one(q.show)) } : { kind: "pages" as const, r: await server.list.execute(one(q.page)) },
  );
  if (view.kind === "month") return <MonthList r={view.r} />;
  const result = view.r;
  if (result.redirectTo) redirect(`/app/records?page=${result.redirectTo}`);
  return (
    <>
      <PageHeader eyebrow={list.total.replace("{n}", result.total.toLocaleString("ko-KR"))} title={list.title} actions={<CreateRecordButton />} />
      {result.total ? (
        <>
          <Rows items={result.items} />
          <Pagination page={result.page} lastPage={result.lastPage} />
        </>
      ) : (
        <Empty title={list.empty.title} />
      )}
    </>
  );
}

function MonthList({ r }: { r: MonthRecordList }) {
  const m = r.month;
  return (
    <>
      <PageHeader
        eyebrow={fill(list.monthTotal, { M: m.month, n: r.total.toLocaleString("ko-KR") })}
        title={list.title}
        actions={
          <>
            <MonthNav base="/app/records" year={m.year} month={m.month} prev={m.prev} next={m.next} />
            <CreateRecordButton />
          </>
        }
      />
      {r.total ? (
        <>
          <Rows items={r.items} />
          {r.more && (
            <div className="mt-6 flex justify-center">
              <AppButton asChild variant="outline">
                <Link href={`/app/records?${new URLSearchParams({ month: m.key, show: String(r.more) })}`} scroll={false}>
                  {list.more}
                </Link>
              </AppButton>
            </div>
          )}
        </>
      ) : (
        <Empty title={m.isCurrent ? list.empty.title : list.monthEmpty} />
      )}
    </>
  );
}

function Rows({ items }: { items: RecordData[] }) {
  return (
    <ul className="rounded-sv-lg border border-sv-border-2 bg-sv-surface px-6 py-1">
      {items.map((r) => (
        <RecordRow key={r.id} record={r} />
      ))}
    </ul>
  );
}

function Empty({ title }: { title: string }) {
  return (
    <StateMessage
      icon={Inbox}
      title={title}
      action={
        <AppButton asChild>
          <Link href="/app/records/new">{list.empty.cta}</Link>
        </AppButton>
      }
    />
  );
}
