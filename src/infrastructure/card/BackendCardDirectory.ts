import type { BackendApiClient } from "@/infrastructure/auth/BackendApiClient";
import { callAsAccount } from "@/infrastructure/record/backendErrors";

/** 서버의 등록 카드 한 장(백엔드 OwnedCardView). 결제수단은 credit_card · check_card */
export type ServerCard = { id: string; name: string; paymentMethod: string; active: boolean };

type CardWire = { id: string; name: string; payment_method: string; is_active: boolean };

/**
 * 로그인한 계정의 등록 카드 — 읽기만 한다(85-login 5-2).
 * 카드 목록은 앱이 통째로 올리는 PUT 이라(백엔드 owned-card.controller) 웹이 보내면 앱에만 있는 카드가 지워진다.
 * 웹에서 카드를 등록하는 길은 5-4 에서 따로 정한다.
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
