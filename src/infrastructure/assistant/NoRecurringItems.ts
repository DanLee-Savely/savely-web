import type { RecurringItemData, RecurringItemRepository } from "@/domain/recurring/RecurringItem";

// 로그인한 계정의 고정지출 — 85-login 5-4 전까지 웹에서 다루지 않는다(앱에서만). 비어 있는 목록이고 쓰기는 받지 않는다
export class NoRecurringItems implements RecurringItemRepository {
  async list(): Promise<RecurringItemData[]> {
    return [];
  }

  async insert(): Promise<void> {
    throw new Error("로그인한 계정은 웹에서 고정지출을 등록하지 않아요");
  }

  async update(): Promise<boolean> {
    throw new Error("로그인한 계정은 웹에서 고정지출을 고치지 않아요");
  }

  async remove(): Promise<boolean> {
    throw new Error("로그인한 계정은 웹에서 고정지출을 지우지 않아요");
  }
}
