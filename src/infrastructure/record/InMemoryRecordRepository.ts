import { type RecordData, RecordEntry } from "@/domain/record/RecordEntry";
import type { RecordPage, RecordRepository } from "@/domain/record/RecordRepository";

// 단위 테스트 전용. 실행 환경의 저장소로 쓰지 않는다 (70-mvp-records §7)
export class InMemoryRecordRepository implements RecordRepository {
  private readonly rows = new Map<string, RecordData>();

  async list(page: number, size: number): Promise<RecordPage> {
    const sorted = [...this.rows.values()].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    );
    return { items: sorted.slice((page - 1) * size, page * size).map(RecordEntry.restore), total: sorted.length };
  }

  async findById(id: string): Promise<RecordEntry | null> {
    const row = this.rows.get(id);
    return row ? RecordEntry.restore(row) : null;
  }

  async insert(entry: RecordEntry): Promise<RecordEntry> {
    this.rows.set(entry.id, entry.toData());
    return entry;
  }

  async insertMany(entries: RecordEntry[]): Promise<number> {
    const fresh = entries.filter((e) => !this.rows.has(e.id));
    for (const e of fresh) this.rows.set(e.id, e.toData());
    return fresh.length;
  }

  async update(entry: RecordEntry): Promise<RecordEntry | null> {
    if (!this.rows.has(entry.id)) return null;
    this.rows.set(entry.id, entry.toData());
    return entry;
  }

  async delete(id: string): Promise<RecordEntry | null> {
    const row = this.rows.get(id);
    this.rows.delete(id);
    return row ? RecordEntry.restore(row) : null;
  }

  /** 집계 테스트용: 저장된 모든 행 */
  all(): RecordData[] {
    return [...this.rows.values()];
  }

  get size(): number {
    return this.rows.size;
  }
}
