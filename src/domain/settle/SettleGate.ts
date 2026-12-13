import type { Clock } from "@/domain/record/Clock";
import { RecordDate } from "@/domain/record/RecordDate";

const SEOUL_TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// 하루 마무리를 열 수 있는가 — 지난 날은 언제든, 오늘은 마무리 시각(서버 사용자 설정, 기본 21:00)부터, 미래는 안 된다.
// 서버는 시각을 막지 않는다 — 앱과 같은 화면 규칙이다(85-login §11, 대표 2026-12-04)
export class SettleGate {
  private constructor(
    readonly hour: number,
    readonly minute: number,
  ) {}

  static of(hour: number, minute: number): SettleGate {
    const ok = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
    return ok(hour, 23) && ok(minute, 59) ? new SettleGate(hour, minute) : SettleGate.DEFAULT;
  }

  static readonly DEFAULT = new SettleGate(21, 0);

  /** 'HH:MM' */
  get label(): string {
    return `${String(this.hour).padStart(2, "0")}:${String(this.minute).padStart(2, "0")}`;
  }

  /** 오늘 마무리 시각이 지났는가(한국 시간) */
  passed(clock: Clock): boolean {
    const [h, m] = SEOUL_TIME.format(clock.now()).split(":").map(Number);
    return h * 60 + m >= this.hour * 60 + this.minute;
  }

  /** [date] 를 지금 마무리할 수 있는가 */
  opens(date: string, clock: Clock): boolean {
    const today = RecordDate.today(clock);
    if (date > today) return false;
    return date < today || this.passed(clock);
  }
}
