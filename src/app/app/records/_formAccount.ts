import type { RecordFormAccount } from "@/components/app/RecordForm";
import { RecordDate } from "@/domain/record/RecordDate";
import type { RecordsServer } from "@/infrastructure/container";

/** 서버 기록 창 — 오늘부터 30일 전까지(백엔드 RECORD_WINDOW_DAYS, 양 끝 포함) */
const RECORD_WINDOW_DAYS = 30;

/** 로그인한 계정이면 폼에 넘길 카드 목록 · 가장 이른 날짜, 체험판이면 null (85-login 5-2) */
export async function formAccount(server: RecordsServer, today: string): Promise<RecordFormAccount | null> {
  if (server.mode !== "account") return null;
  const cards = (await server.cards()).map((c) => ({ name: c.name, paymentMethod: c.paymentMethod }));
  return { cards, minDate: RecordDate.addDays(today, -RECORD_WINDOW_DAYS) };
}
