import { RecordDate } from "@/domain/record/RecordDate";

// 서버가 주는 ISO 주 표기('2026-W48') → 그 주의 일요일 날짜. 달력의 ★ 는 완벽한 주의 일요일 칸에 단다(앱과 같다)
export class IsoWeek {
  static sundayOf(key: string): string | null {
    const m = /^(\d{4})-W(\d{2})$/.exec(key);
    if (!m) return null;
    const jan4 = `${m[1]}-01-04`;
    const firstMonday = RecordDate.addDays(jan4, -RecordDate.weekday(jan4));
    return RecordDate.addDays(firstMonday, (Number(m[2]) - 1) * 7 + 6);
  }
}
