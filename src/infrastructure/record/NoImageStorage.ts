import { ImageUploadError } from "@/domain/record/errors";
import type { ImageStorage } from "@/domain/record/ImageStorage";

// 로그인한 계정은 사진을 올리지 않는다(백엔드 §1-9 웹 사진 첨부 안 함) — 폼에 사진 칸이 없다.
// 그래도 사진이 들어오면 저장하지 않고 실패로 알린다
export class NoImageStorage implements ImageStorage {
  async put(): Promise<string> {
    throw new ImageUploadError();
  }

  async get(): Promise<null> {
    return null;
  }

  async remove(): Promise<void> {}
}
