import type { InMemoryRecordRepository } from "./InMemoryRecordRepository";
import { ListStatsReader } from "./ListStatsReader";

// 단위 테스트 전용 — InMemoryRecordRepository의 행으로 D1 집계와 같은 결과를 만든다(계산은 ListStatsReader)
export class InMemoryRecordStatsReader extends ListStatsReader {
  constructor(repository: InMemoryRecordRepository) {
    super(async () => repository.all());
  }
}
