import type { CardRepository, OwnedCard } from "@/domain/card/OwnedCard";
import type { BackendCardDirectory } from "./BackendCardDirectory";

// 대화로 기록하기의 등록 카드 — 로그인한 계정은 서버 카드(쓰는 것만, 85-login §12).
// 문장에서 카드 이름을 알아보는 목록이고, 「등록하기」를 누르면 서버에 한 장 추가한다(앱 · 웹이 함께 쓰는 목록)
export class BackendCardRepository implements CardRepository {
  constructor(private readonly directory: BackendCardDirectory) {}

  async list(): Promise<OwnedCard[]> {
    return (await this.directory.active()).map((c) => ({ id: c.id, name: c.name, method: c.paymentMethod, createdAt: "" }));
  }

  /** 같은 이름이 이미 쓰는 카드에 있으면 넣지 않고 false. 서버는 같은 이름이면 그 카드를 살린다(내려간 카드 되살리기) */
  async insert(card: OwnedCard): Promise<boolean> {
    if ((await this.directory.active()).some((c) => c.name === card.name)) return false;
    await this.directory.add(card.name, card.method);
    return true;
  }
}
