import type { RecordEntry } from "./RecordEntry";

export type RecordPage = { items: RecordEntry[]; total: number };

/**
 * 기록 한 건 읽기 · 쓰기 — 체험판(D1)과 로그인한 계정(백엔드) 둘 다 이것을 구현한다(85-login 5-2).
 * 저장 결과를 돌려받는 이유: 백엔드는 기록 id 를 스스로 정하고(보낸 id 는 중복 방지 번호 client_id 로 쓴다),
 * 카드값 결제 같은 기록은 구분을 바꿔 저장한다(백엔드 §1-3 자동 분류) — 화면은 서버가 저장한 값을 보여 준다.
 */
export interface RecordStore {
  findById(id: string): Promise<RecordEntry | null>;
  /** 저장한 기록 */
  insert(entry: RecordEntry): Promise<RecordEntry>;
  /**
   * 여러 건을 한 번에 넣는다. 같은 id가 이미 있으면 그 건은 넣지 않는다 — 다시 눌러도 중복되지 않게(80 K16). 새로 넣은 건수.
   * [links]: 기록 id → 고정지출 id(「기록할게요」로 만든 기록, 85-login §12). 로그인한 계정만 서버에 남긴다(표시 전용 — 앱 월 결산)
   */
  insertMany(entries: RecordEntry[], links?: ReadonlyMap<string, string>): Promise<number>;
  /** 고친 기록. 그사이 지워졌으면 null */
  update(entry: RecordEntry): Promise<RecordEntry | null>;
  /** 지운 기록의 사진 키(사진 정리용), 이미 없으면 null */
  delete(id: string): Promise<{ imageKey: string | null } | null>;
}

// 체험판 저장소: 쪽 번호 목록이 더 있다. 정렬: 날짜 최신순, 같은 날짜는 만든 시각 최신순 (70-mvp-records §4-1)
// (D1 은 한 트랜잭션 batch 로 insertMany 를 한다 — 모두 들어가거나 하나도 안 들어간다)
export interface RecordRepository extends RecordStore {
  /** page는 1부터 */
  list(page: number, size: number): Promise<RecordPage>;
}

/** 로그인한 계정의 한 달 기록 전부(날짜 최신순 · 같은 날은 만든 순서 역순). [month] 는 'YYYY-MM' */
export interface RecordMonthReader {
  month(month: string): Promise<RecordEntry[]>;
}
