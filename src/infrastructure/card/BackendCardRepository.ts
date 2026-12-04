import type { CardRepository, OwnedCard } from "@/domain/card/OwnedCard";
import type { BackendCardDirectory } from "./BackendCardDirectory";

// 대화로 기록하기가 문장에서 카드 이름을 알아보는 목록 — 로그인한 계정은 서버에 등록한 카드(쓰는 것만, 85-login 5-2).
// 읽기만 한다: 웹에서 카드를 등록하면 앱에만 있는 카드가 지워진다(카드 목록은 통째로 올리는 PUT). 등록은 5-4 에서 정한다
export class BackendCardRepository implements CardRepository {
  constructor(private readonly directory: BackendCardDirectory) {}

  async list(): Promise<OwnedCard[]> {
    return (await this.directory.active()).map((c) => ({ id: c.id, name: c.name, method: c.paymentMethod, createdAt: "" }));
  }

  async insert(): Promise<boolean> {
    throw new Error("로그인한 계정은 웹에서 카드를 등록하지 않아요");
  }
}
