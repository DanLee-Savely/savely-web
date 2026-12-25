import type { AccountGateway } from "@/domain/auth/ports";

// 탈퇴 — 서버 계정을 닫는다. 30일 뒤 서버가 식별정보를 파기한다. 웹 체험판 데이터(D1)는 계정과 무관해 건드리지 않는다
export class CloseAccountService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(accessToken: string): Promise<{ appleManualUnlinkRequired: boolean }> {
    return this.gateway.closeAccount(accessToken);
  }
}
