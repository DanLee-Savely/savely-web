import type { Clock } from "@/domain/record/Clock";
import { InvalidRecordError } from "@/domain/record/errors";
import { ImageFile } from "@/domain/record/ImageFile";
import type { ImageStorage } from "@/domain/record/ImageStorage";
import { type RecordData, type RecordDraft, RecordEntry } from "@/domain/record/RecordEntry";
import type { RecordStore } from "@/domain/record/RecordRepository";

/**
 * [clientId]: 폼을 열 때 만든 번호(UUID). 있으면 기록 id 로 쓴다 — 로그인한 계정은 이 값이 서버의 중복 방지 번호(client_id)라
 * 응답을 못 받고 다시 눌러도 기록이 두 번 생기지 않는다. 꼴이 틀리면 새로 만든다
 */
export type CreateRecordCommand = { draft: RecordDraft; image: Uint8Array | null; clientId?: string | null };

// 등록: 검증 → 사진 업로드 → 기록 저장. 업로드가 실패하면 기록을 저장하지 않고, 저장이 실패하면 올린 사진을 지운다 (§4-3)
export class CreateRecordService {
  constructor(
    private readonly repository: RecordStore,
    private readonly images: ImageStorage,
    private readonly clock: Clock,
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {}

  async execute({ draft, image, clientId = null }: CreateRecordCommand): Promise<RecordData> {
    const errors = RecordEntry.check(draft, this.clock, image);
    if (Object.keys(errors).length) throw new InvalidRecordError(errors);
    const entry = RecordEntry.create(clientId && RecordEntry.isId(clientId) ? clientId : this.newId(), draft, this.clock);
    const key = image ? await this.images.put(entry.id, ImageFile.create(image)) : null;
    try {
      return (await this.repository.insert(entry.withImage(key))).toData();
    } catch (e) {
      if (key) await this.images.remove(key);
      throw e;
    }
  }
}
