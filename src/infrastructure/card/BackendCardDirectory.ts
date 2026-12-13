import type { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import { callAsAccount } from "@/infrastructure/record/backendErrors";

/** 서버의 등록 카드 한 장(백엔드 OwnedCardView). 결제수단은 credit_card · check_card */
export type ServerCard = { id: string; name: string; paymentMethod: string; active: boolean };

type CardWire = { id: string; name: string; payment_method: string; is_active: boolean };

/**
 * 로그인한 계정의 등록 카드(85-login 5-2 · §12). 추가는 한 장씩(`POST /v1/cards`) — 목록 통째 교체(PUT)는 쓰지 않는다
 * (앱에만 있는 카드를 내린다). 웹에는 카드 보기 · 삭제 화면이 없다(80 U-W3, 등록만).
 *
 * 기록은 카드 id(owned_card_id)를 가리키고 화면은 이름을 보여 준다. 내려간 카드도 지난 기록의 이름표라
 * include_inactive=true 로 함께 받는다 — 고르는 칸에는 쓰는 카드(active)만 띄운다.
 * 한 요청(화면 하나 · 액션 하나) 안에서 한 번만 받는다.
 */
export class BackendCardDirectory {
  private cards: Promise<ServerCard[]> | null = null;

  constructor(
    private readonly api: BackendApiClient,
    private readonly accessToken: string,
  ) {}

  all(): Promise<ServerCard[]> {
    this.cards ??= callAsAccount<CardWire[]>(this.api, { method: "GET", path: "/v1/cards?include_inactive=true", accessToken: this.accessToken }).then((list) =>
      list.map((c) => ({ id: c.id, name: c.name, paymentMethod: c.payment_method, active: c.is_active })),
    );
    return this.cards;
  }

  /**
   * 카드 한 장 추가(`POST /v1/cards`, 85-login §12). 같은 이름이 서버에 있으면 그 카드를 살린다(멱등).
   * 앱도 한 장씩 맞추므로(앱 DB v30) 웹이 추가한 카드를 앱이 내리지 않는다. 추가한 뒤 이 요청 안의 목록을 다시 받는다
   */
  async add(name: string, paymentMethod: string): Promise<ServerCard> {
    const c = await callAsAccount<CardWire>(this.api, { method: "POST", path: "/v1/cards", accessToken: this.accessToken, body: { name, payment_method: paymentMethod } });
    this.cards = null;
    return { id: c.id, name: c.name, paymentMethod: c.payment_method, active: c.is_active };
  }

  /** 고를 수 있는 카드(쓰는 것만), 등록한 순서 */
  async active(): Promise<ServerCard[]> {
    return (await this.all()).filter((c) => c.active);
  }

  async nameOf(id: string | null): Promise<string | null> {
    if (!id) return null;
    return (await this.all()).find((c) => c.id === id)?.name ?? null;
  }

  /**
   * 이름 → 카드 id. 쓰는 카드 · 같은 결제수단을 먼저 본다 — 내려간 카드로 적은 지난 기록을 고쳐도 이름표가 남게 내려간 카드까지 찾는다.
   * 등록하지 않은 이름이면 null(카드 이름 없이 저장된다. 웹 화면은 등록 카드 중에서만 고르게 한다)
   */
  async idOf(name: string, paymentMethod: string | null): Promise<string | null> {
    const rank = (c: ServerCard) => (c.active ? 0 : 2) + (c.paymentMethod === paymentMethod ? 0 : 1);
    const hits = (await this.all()).filter((c) => c.name === name).sort((a, b) => rank(a) - rank(b));
    return hits[0]?.id ?? null;
  }
}
