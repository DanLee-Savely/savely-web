import { AccountRejectedError } from "@/domain/auth/errors";
import { RecordNotFoundError } from "@/domain/record/errors";
import { CARD_METHODS, type RecordData, RecordEntry, type RecordKind } from "@/domain/record/RecordEntry";
import type { RecordMonthReader, RecordStore } from "@/domain/record/RecordRepository";
import type { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import type { BackendCardDirectory } from "@/infrastructure/card/BackendCardDirectory";
import { callAsAccount } from "./backendErrors";

/** 백엔드 RecordView(금액은 문자열로 온다 — BigInt) */
type RecordWire = {
  id: string;
  kind: RecordKind;
  amount: string | number;
  record_date: string;
  payment_method: string | null;
  category_id: string | null;
  title: string | null;
  memo: string | null;
  reason: string | null;
  feeling: string | null;
  owned_card_id: string | null;
  created_at: string;
  updated_at: string;
};

/** 월 목록 한 쪽의 최대 건수(백엔드 MAX_PAGE_SIZE) — 이보다 적게 오면 마지막 쪽이다 */
const PAGE_SIZE = 100;
/** 한 달에서 넘겨 볼 최대 쪽 수. 하루 100건 × 31일 = 3,100건이 들어간다(백엔드 하루 한도) */
const MAX_PAGES = 32;

/**
 * 로그인한 계정의 기록 — 백엔드 /v1/records (85-login 5-2). 사진은 없다(백엔드 §1-9 웹 사진 첨부 안 함).
 * 한 요청(화면 하나 · 액션 하나)마다 새로 만든다 — 달마다 받은 기록을 그 요청 안에서만 다시 쓴다.
 *
 * - 새 기록: 웹이 만든 id 를 client_id 로 보낸다. 서버가 같은 client_id 를 이미 받았으면 그 기록을 돌려준다(중복 없음).
 *   서버 id 는 따로 정해지고, 카드값 결제처럼 보이는 지출은 구분이 바뀌어 저장될 수 있다(백엔드 §1-3) — 돌려받은 값을 쓴다.
 * - 카드: 기록은 카드 id 를 가리킨다. 웹 화면 값은 카드 이름이라 등록 카드 목록으로 서로 바꾼다.
 */
export class BackendRecordStore implements RecordStore, RecordMonthReader {
  private readonly months = new Map<string, Promise<RecordEntry[]>>();

  constructor(
    private readonly api: BackendApiClient,
    private readonly accessToken: string,
    private readonly cards: BackendCardDirectory,
  ) {}

  async findById(id: string): Promise<RecordEntry | null> {
    try {
      return await this.toEntry(await this.call<RecordWire>("GET", `/v1/records/${id}`));
    } catch (e) {
      if (e instanceof RecordNotFoundError) return null;
      throw e;
    }
  }

  /**
   * [recurringItemId]: 「기록할게요」로 만든 기록이면 그 고정지출의 서버 id(표시 전용 연결 — 백엔드 §1-10).
   * 서버가 그 연결을 받지 않으면(지워진 고정지출 등, `recurring_item_link_invalid`) 연결 없이 다시 보낸다 — 앱과 같다
   */
  async insert(entry: RecordEntry, recurringItemId: string | null = null): Promise<RecordEntry> {
    const d = entry.toData();
    const fields = await this.fields(d);
    // 만들 때는 빈 칸을 보내지 않는다(서버 DTO 가 null 을 받지 않는 칸이 있다)
    const body = { ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null)), client_id: d.id };
    if (!recurringItemId) return this.toEntry(await this.call<RecordWire>("POST", "/v1/records", body));
    try {
      return await this.toEntry(await this.call<RecordWire>("POST", "/v1/records", { ...body, recurring_item_id: recurringItemId }));
    } catch (e) {
      if (!(e instanceof AccountRejectedError && e.code === "recurring_item_link_invalid")) throw e;
      return this.toEntry(await this.call<RecordWire>("POST", "/v1/records", body));
    }
  }

  /** 한 건씩 보낸다 — client_id 가 같으면 서버가 새로 만들지 않아 다시 눌러도 중복되지 않는다. 도중에 실패하면 거기서 멈춘다 */
  async insertMany(entries: RecordEntry[], links?: ReadonlyMap<string, string>): Promise<number> {
    for (const e of entries) await this.insert(e, links?.get(e.id) ?? null);
    return entries.length;
  }

  /** 모든 칸을 보낸다 — null 은 지운다(백엔드 §1-9 「null = 지운다」) */
  async update(entry: RecordEntry): Promise<RecordEntry | null> {
    const d = entry.toData();
    try {
      return await this.toEntry(await this.call<RecordWire>("PATCH", `/v1/records/${d.id}`, await this.fields(d)));
    } catch (e) {
      if (e instanceof RecordNotFoundError) return null;
      throw e;
    }
  }

  async delete(id: string): Promise<{ imageKey: null } | null> {
    try {
      await this.call("DELETE", `/v1/records/${id}`);
      return { imageKey: null };
    } catch (e) {
      if (e instanceof RecordNotFoundError) return null;
      throw e;
    }
  }

  /** 한 달 기록 전부. 같은 요청 안에서는 한 번만 받는다 */
  month(month: string): Promise<RecordEntry[]> {
    let cached = this.months.get(month);
    if (!cached) {
      cached = this.fetchMonth(month);
      this.months.set(month, cached);
    }
    return cached;
  }

  /** 기간(양 끝 포함)의 기록 행 — 집계(ListStatsReader)가 쓴다. 기간이 걸친 달을 모두 받는다 */
  async between(from: string, to: string): Promise<RecordData[]> {
    const months: string[] = [];
    for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = nextMonth(m)) months.push(m);
    const lists = await Promise.all(months.map((m) => this.month(m)));
    return lists.flat().map((e) => e.toData()).filter((r) => r.date >= from && r.date <= to);
  }

  private async fetchMonth(month: string): Promise<RecordEntry[]> {
    const rows: RecordWire[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const query: URLSearchParams = new URLSearchParams({ month, ...(cursor ? { cursor } : {}) });
      const list: RecordWire[] = await this.call<RecordWire[]>("GET", `/v1/records?${query}`);
      rows.push(...list);
      if (list.length < PAGE_SIZE) break;
      cursor = list[list.length - 1].id;
    }
    const entries = await Promise.all(rows.map((r) => this.toEntry(r)));
    return entries.sort((a, b) => order(a.toData(), b.toData()));
  }

  /** 서버 DTO 의 칸들. 지출이 아니면 지출 전용 칸은 도메인이 이미 비웠다 */
  private async fields(d: RecordData): Promise<Record<string, string | number | null>> {
    return {
      kind: d.kind,
      amount: d.amount,
      record_date: d.date,
      category_id: d.categoryId,
      title: d.title,
      memo: d.memo,
      payment_method: d.paymentMethod,
      reason: d.reason,
      feeling: d.feeling,
      owned_card_id: d.cardName ? await this.cards.idOf(d.cardName, d.paymentMethod) : null,
    };
  }

  private async toEntry(w: RecordWire): Promise<RecordEntry> {
    const byCard = w.kind === "expense" && !!w.payment_method && CARD_METHODS.includes(w.payment_method);
    return RecordEntry.restore({
      id: w.id,
      kind: w.kind,
      amount: Number(w.amount),
      date: w.record_date,
      categoryId: w.category_id,
      title: w.title,
      paymentMethod: w.payment_method,
      cardName: byCard ? await this.cards.nameOf(w.owned_card_id) : null,
      reason: w.reason,
      feeling: w.feeling,
      memo: w.memo,
      imageKey: null,
      createdAt: w.created_at,
      updatedAt: w.updated_at,
    });
  }

  private call<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
    return callAsAccount<T>(this.api, { method, path, accessToken: this.accessToken, body });
  }
}

/** 날짜 최신순, 같은 날은 만든 순서 역순(체험판 목록과 같다) */
const order = (a: RecordData, b: RecordData): number => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

function nextMonth(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
}
