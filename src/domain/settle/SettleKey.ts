// 하루 마무리 중복 방지 번호(Idempotency-Key) — 기기와 날짜로 정해지는 UUID(v4 형식). 앱 settle_key.dart 와 같은 계산이다.
// 같은 날짜를 다시 마무리할 때 같은 번호라야 서버가 처음 결과를 그대로 돌려준다(이중 적립 없음).
// 저장하지 않고 계산한다 — 저장한 값을 잃으면 같은 날짜에 다른 번호가 나간다.
// 보안용이 아니다(FNV-1a): 같은 입력에 같은 값, 다른 입력에 고르게 다른 값이면 된다. 기기 ID 를 섞어 누구나 같은 번호를 쓰지 않게 한다

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

function fnv1a32(text: string): number {
  let h = FNV_OFFSET;
  for (const byte of new TextEncoder().encode(text)) {
    h ^= byte;
    h = Math.imul(h, FNV_PRIME) >>> 0;
  }
  return h >>> 0;
}

export class SettleKey {
  private constructor(readonly value: string) {}

  /** [deviceId] 이 브라우저의 기기 ID, [date] 'YYYY-MM-DD' */
  static of(deviceId: string, date: string): SettleKey {
    const seed = `savely-settle|${deviceId}|${date}`;
    const bytes: number[] = [];
    for (let round = 0; round < 4; round++) {
      const h = fnv1a32(`${round}|${seed}`);
      bytes.push((h >>> 24) & 0xff, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
    const hex = (from: number, to: number) => bytes.slice(from, to).map((b) => b.toString(16).padStart(2, "0")).join("");
    return new SettleKey(`${hex(0, 4)}-${hex(4, 6)}-${hex(6, 8)}-${hex(8, 10)}-${hex(10, 16)}`);
  }

  toString(): string {
    return this.value;
  }
}
