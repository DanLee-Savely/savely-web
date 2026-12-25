import type { Clock } from "@/domain/record/Clock";
import type { AuthProvider } from "@/domain/auth/AuthProvider";
import { AuthSession } from "@/domain/auth/AuthSession";
import { LoginExpiredError, ProviderLoginFailedError } from "@/domain/auth/errors";
import type { OAuthTransaction } from "@/domain/auth/OAuthTransaction";
import type { AccountGateway, OAuthProviderClient, ProviderCallback, WebDeviceInfo } from "@/domain/auth/ports";
import { blocksWeb, signupStepFrom, type SignupStep } from "@/domain/auth/SignupStep";

export type CompletedLogin = { session: AuthSession; step: SignupStep; returnTo: string };

// 로그인 완료 — 시작 기록과 대조 → 제공자에서 ID 토큰 → 백엔드 social-login(nonce 포함) → 세션
// SAFETY: 서버는 서명 검증한 ID 토큰만 믿는다. 웹은 이름 · 이메일을 받지도 보내지도 않는다
export class CompleteLoginService {
  constructor(
    private readonly providers: readonly OAuthProviderClient[],
    private readonly gateway: AccountGateway,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    provider: AuthProvider;
    callback: ProviderCallback;
    transaction: OAuthTransaction | null;
    device: WebDeviceInfo;
  }): Promise<CompletedLogin> {
    const now = this.clock.now();
    const tx = input.transaction;
    if (!tx) throw new LoginExpiredError();
    tx.verify(input.provider, input.callback.state, now);
    // 사용자가 제공자 화면에서 취소했거나 제공자가 거절했다. 원인 문자열은 화면에 내보내지 않는다
    if (input.callback.error) throw new ProviderLoginFailedError(input.callback.error);
    const client = this.providers.find((p) => p.provider === input.provider);
    if (!client) throw new ProviderLoginFailedError(`${input.provider} 설정 없음`);

    const idToken = await client.idToken(input.callback, tx);
    const login = await this.gateway.socialLogin({ provider: input.provider, idToken, nonce: tx.nonce, device: input.device });
    const step = signupStepFrom(login.nextStep);
    return {
      session: AuthSession.fromTokens(login.accessToken, login.refreshToken, login.expiresInSec, now, { ready: !blocksWeb(step), nickname: login.nickname }),
      step,
      returnTo: tx.returnTo,
    };
  }
}
