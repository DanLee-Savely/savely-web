import type { Clock } from "@/domain/record/Clock";
import { MonthKey } from "@/domain/record/MonthKey";
import type { RecordData } from "@/domain/record/RecordEntry";
import type { RecordMonthReader } from "@/domain/record/RecordRepository";
import { type MonthView, monthView } from "./monthView";

export type MonthRecordList = {
  month: MonthView;
  items: RecordData[];
  /** 그 달의 전체 건수 */
  total: number;
  /** 「더 보기」를 누르면 넘길 show 값. 다 보여 줬으면 null */
  more: number | null;
};

// 로그인한 계정의 목록 /app/records?month=YYYY-MM&show=N (85-login 5-2).
// 앱처럼 달 단위로 본다. 한 번에 [step]건, 「더 보기」마다 [step]건씩 늘린다. 잘못된 · 미래 달은 이번 달
export class ListMonthRecordsService {
  constructor(
    private readonly reader: RecordMonthReader,
    private readonly clock: Clock,
    private readonly step = 50,
  ) {}

  async execute(rawMonth: string | undefined, rawShow: string | undefined): Promise<MonthRecordList> {
    const month = MonthKey.parse(rawMonth, this.clock);
    const all = await this.reader.month(month.key);
    const asked = /^\d{1,5}$/.test(rawShow ?? "") ? Number(rawShow) : this.step;
    const show = Math.max(this.step, Math.ceil(asked / this.step) * this.step);
    return {
      month: monthView(month),
      items: all.slice(0, show).map((e) => e.toData()),
      total: all.length,
      more: all.length > show ? show + this.step : null,
    };
  }
}
