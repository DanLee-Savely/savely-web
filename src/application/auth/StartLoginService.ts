import type { Clock } from "@/domain/record/Clock";
import type { AuthProvider } from "@/domain/auth/AuthProvider";
import { OAuthTransaction, type RandomSource } from "@/domain/auth/OAuthTransaction";
import type { OAuthProviderClient } from "@/domain/auth/ports";
import { ProviderLoginFailedError } from "@/domain/auth/errors";

// 로그인 시작 — 시작 기록(state · nonce · PKCE)을 만들고 제공자 인가 주소를 돌려준다. 기록은 부른 쪽이 암호화 쿠키에 둔다
export class StartLoginService {
  constructor(
    private readonly providers: readonly OAuthProviderClient[],
    private readonly random: RandomSource,
    private readonly clock: Clock,
  ) {}

  async execute(input: { provider: AuthProvider; returnTo: string | null }): Promise<{ url: string; transaction: OAuthTransaction }> {
    const client = this.providers.find((p) => p.provider === input.provider);
    if (!client) throw new ProviderLoginFailedError(`${input.provider} 설정 없음`);
    const transaction = OAuthTransaction.start(input.provider, this.random, this.clock.now(), input.returnTo);
    return { url: await client.authorizeUrl(transaction), transaction };
  }
}
