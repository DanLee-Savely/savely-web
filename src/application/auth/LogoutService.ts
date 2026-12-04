import type { AuthSession } from "@/domain/auth/AuthSession";
import type { AccountGateway } from "@/domain/auth/ports";

// 로그아웃 — 서버의 이 기기 세션을 끝낸다. 서버에 못 알려도 부른 쪽은 쿠키를 지운다(로그아웃은 실패하면 안 된다)
export class LogoutService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(session: AuthSession, deviceId: string): Promise<void> {
    try {
      await this.gateway.logout({ accessToken: session.accessToken, deviceId });
    } catch {
      // 이미 만료된 접속 토큰 · 끊김. 서버 세션은 14일 뒤 스스로 끝난다
    }
  }
}
