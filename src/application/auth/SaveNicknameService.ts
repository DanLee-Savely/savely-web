import { Nickname } from "@/domain/auth/Nickname";
import type { AccountGateway } from "@/domain/auth/ports";

// 닉네임 저장 — 길이는 여기서, 금칙어(사칭) · 보이지 않는 문자는 서버가 판정한다(거절하면 서버 문장을 그대로 보여 준다)
export class SaveNicknameService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(accessToken: string, raw: string): Promise<void> {
    await this.gateway.saveNickname(accessToken, Nickname.create(raw).toString());
  }
}
