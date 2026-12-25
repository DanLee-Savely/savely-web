import type { AccountGateway, AccountProfile } from "@/domain/auth/ports";

// 계정 화면 · 사이드바가 보여 줄 것(닉네임 · 연결된 로그인 수단)
export class GetAccountService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(accessToken: string): Promise<AccountProfile> {
    return this.gateway.profile(accessToken);
  }
}
