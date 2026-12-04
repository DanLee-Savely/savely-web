import type { Clock } from "@/domain/record/Clock";
import type { AuthSession } from "@/domain/auth/AuthSession";
import type { AccountGateway } from "@/domain/auth/ports";

// 접속 토큰이 곧 만료되면 갱신한다. 갱신하면 refresh 토큰도 바뀐다(회전) — 부른 쪽이 새 세션을 쿠키에 다시 써야 한다
// 경합(SessionContestedError) · 끝(SessionEndedError)은 그대로 올린다
export class RefreshSessionService {
  constructor(
    private readonly gateway: AccountGateway,
    private readonly clock: Clock,
  ) {}

  async execute(session: AuthSession, deviceId: string): Promise<{ session: AuthSession; refreshed: boolean }> {
    const now = this.clock.now();
    if (!session.needsRefresh(now)) return { session, refreshed: false };
    const login = await this.gateway.refresh({ refreshToken: session.refreshToken, deviceId });
    return { session: session.withTokens(login.accessToken, login.refreshToken, login.expiresInSec, now), refreshed: true };
  }
}
