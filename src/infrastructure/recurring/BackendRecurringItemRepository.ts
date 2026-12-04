import { RecordNotFoundError } from "@/domain/record/errors";
import type { RecordKind } from "@/domain/record/RecordEntry";
import type { RecurringItemData, RecurringItemRepository } from "@/domain/recurring/RecurringItem";
import type { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import type { BackendCardDirectory } from "@/infrastructure/card/BackendCardDirectory";
import { callAsAccount } from "@/infrastructure/record/backendErrors";
import { AccountRejectedError } from "@/domain/auth/errors";

/** 백엔드 RecurringItemView(금액은 문자열) */
type ItemWire = {
  id: string;
  kind: RecordKind;
  amount: string | number;
  day_of_month: number;
  title: string;
  category_id: string | null;
  payment_method: string | null;
  owned_card_id: string | null;
  skipped_month: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};
type ChangesWire = { items: ItemWire[]; next_cursor: string | null };

/** 넘겨 볼 최대 쪽 수 — 지운 항목까지 내려오지만 등록은 하루 100건 · 지우지 않은 것 30개라 넉넉하다 */
const MAX_PAGES = 20;

/**
 * 로그인한 계정의 고정지출 — 백엔드 /v1/recurring-items (85-login §12, 백엔드 docs/고정지출-동기화-명세.md).
 * 앱과 같은 서버 목록이라 웹에서 등록 · 고치기 · 지우기를 하면 앱에도 그대로 보인다.
 *
 * - 목록: 따로 목록 API 가 없어 변경분(`/changes`, since 없이)을 끝까지 받고 지운 항목을 뺀다. 등록한 순서대로
 * - 등록: 웹이 만든 id 를 client_id 로 보낸다(다시 눌러도 하나). 서버 id 는 따로 정해진다 — 화면은 등록 뒤 목록을 다시 받는다
 * - 카드: 서버는 카드 id(owned_card_id), 화면은 카드 이름 — 등록 카드 목록으로 바꾼다
 * 한 요청(액션 하나)마다 새로 만든다
 */
export class BackendRecurringItemRepository implements RecurringItemRepository {
  constructor(
    private readonly api: BackendApiClient,
    private readonly accessToken: string,
    private readonly cards: BackendCardDirectory,
  ) {}

  async list(): Promise<RecurringItemData[]> {
    const rows: ItemWire[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const query: URLSearchParams = new URLSearchParams(cursor ? { cursor } : {});
      const res: ChangesWire = await this.call<ChangesWire>("GET", `/v1/recurring-items/changes${cursor ? `?${query}` : ""}`);
      rows.push(...res.items);
      if (!res.next_cursor) break;
      cursor = res.next_cursor;
    }
    const live = rows.filter((r) => !r.deleted_at).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    return Promise.all(live.map((r) => this.toData(r)));
  }

  async insert(item: RecurringItemData): Promise<void> {
    const body = Object.fromEntries(Object.entries(await this.fields(item)).filter(([, v]) => v !== null));
    await this.call("POST", "/v1/recurring-items", { ...body, client_id: item.id });
  }

  /** 모든 칸을 보낸다 — null 은 지운다(명세 「생략 = 그대로, null = 지운다」) */
  async update(item: RecurringItemData): Promise<boolean> {
    const body = await this.fields(item);
    return this.found(() => this.call("PATCH", `/v1/recurring-items/${item.id}`, body));
  }

  async remove(id: string): Promise<boolean> {
    return this.found(() => this.call("DELETE", `/v1/recurring-items/${id}`));
  }

  /** 「이번 달은 아니에요」 — 그 달에는 웹 · 앱 어디서도 다시 묻지 않는다 */
  async skipMonth(id: string, month: string): Promise<boolean> {
    return this.found(() => this.call("PATCH", `/v1/recurring-items/${id}`, { skipped_month: month }));
  }

  private async fields(i: RecurringItemData): Promise<Record<string, string | number | null>> {
    return {
      kind: i.kind,
      amount: i.amount,
      day_of_month: i.dayOfMonth,
      title: i.title,
      category_id: i.categoryId,
      payment_method: i.paymentMethod,
      owned_card_id: i.cardName ? await this.cards.idOf(i.cardName, i.paymentMethod) : null,
    };
  }

  private async toData(r: ItemWire): Promise<RecurringItemData> {
    return {
      id: r.id,
      kind: r.kind,
      amount: Number(r.amount),
      dayOfMonth: r.day_of_month,
      title: r.title,
      categoryId: r.category_id,
      paymentMethod: r.payment_method,
      cardName: await this.cards.nameOf(r.owned_card_id),
      skippedMonth: r.skipped_month,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /** 없는 항목(그사이 지워짐 · 남의 것)이면 false */
  private async found(run: () => Promise<unknown>): Promise<boolean> {
    try {
      await run();
      return true;
    } catch (e) {
      if (e instanceof RecordNotFoundError) return false;
      if (e instanceof AccountRejectedError && e.status === 404) return false;
      throw e;
    }
  }

  private call<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
    return callAsAccount<T>(this.api, { method, path, accessToken: this.accessToken, body });
  }
}
