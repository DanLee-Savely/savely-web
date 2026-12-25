import type { AuthProvider } from "@/domain/auth/AuthProvider";
import { isConsentCode, type ConsentCode } from "@/domain/auth/ConsentItem";
import { AccountRejectedError, SessionContestedError, SessionEndedError } from "@/domain/auth/errors";
import type { AccountGateway, AccountProfile, BackendLogin, ConsentState, WebDeviceInfo } from "@/domain/auth/ports";
import type { BackendApiClient } from "./BackendApiClient";

type LoginWire = { access_token: string; refresh_token: string; expires_in: number; next_step?: string | null; user?: { nickname?: string | null } };
type ProfileWire = { nickname: string | null; onboarding_completed_at: string | null; auth_providers?: string[] };
type ConsentWire = { all_required_granted: boolean; consents?: { consent_type: string; granted: boolean }[] };

// 백엔드 계정 API(백엔드 docs/클라이언트-통합-가이드.md 1절 · 3절). 서버 DTO 는 모두 strict — 모르는 키를 넣지 않는다
export class BackendAccountGateway implements AccountGateway {
  constructor(private readonly api: BackendApiClient) {}

  async socialLogin(input: { provider: AuthProvider; idToken: string; nonce: string; device: WebDeviceInfo }): Promise<BackendLogin> {
    const wire = await this.api.call<LoginWire>({
      method: "POST",
      path: "/v1/auth/social-login",
      // 웹은 nonce 필수(서버가 없으면 400). Apple 인가 코드는 웹에서 아직 받지 않는다(서버 400) — 보내지 않는다
      body: { provider: input.provider, id_token: input.idToken, nonce: input.nonce, device_info: input.device },
    });
    return toLogin(wire);
  }

  async refresh(input: { refreshToken: string; deviceId: string }): Promise<BackendLogin> {
    try {
      return toLogin(await this.api.call<LoginWire>({ method: "POST", path: "/v1/auth/refresh", body: { refresh_token: input.refreshToken, device_id: input.deviceId } }));
    } catch (e) {
      if (e instanceof AccountRejectedError && e.code === "refresh_token_superseded") throw new SessionContestedError();
      if (e instanceof AccountRejectedError && (e.status === 401 || e.status === 403)) throw new SessionEndedError();
      throw e;
    }
  }

  async logout(input: { accessToken: string; deviceId: string }): Promise<void> {
    await this.api.call({ method: "POST", path: "/v1/auth/logout", accessToken: input.accessToken, body: { device_id: input.deviceId } });
  }

  async profile(accessToken: string): Promise<AccountProfile> {
    const me = await this.authed<ProfileWire>({ method: "GET", path: "/v1/users/me", accessToken });
    return { nickname: me.nickname || null, onboardingCompletedAt: me.onboarding_completed_at, authProviders: me.auth_providers ?? [] };
  }

  async consents(accessToken: string): Promise<ConsentState> {
    const c = await this.authed<ConsentWire>({ method: "GET", path: "/v1/consents", accessToken });
    const granted: Partial<Record<ConsentCode, boolean>> = {};
    for (const item of c.consents ?? []) if (isConsentCode(item.consent_type)) granted[item.consent_type] = item.granted;
    return { allRequiredGranted: c.all_required_granted, granted };
  }

  async saveNickname(accessToken: string, nickname: string): Promise<void> {
    await this.authed({ method: "PATCH", path: "/v1/users/me/nickname", accessToken, body: { nickname } });
  }

  async saveConsents(accessToken: string, granted: Record<ConsentCode, boolean>): Promise<void> {
    const consents = Object.entries(granted).map(([consent_type, value]) => ({ consent_type, granted: value }));
    await this.authed({ method: "PUT", path: "/v1/consents", accessToken, body: { consents } });
  }

  async closeAccount(accessToken: string): Promise<{ appleManualUnlinkRequired: boolean }> {
    const r = await this.authed<{ apple_manual_unlink_required?: boolean }>({ method: "DELETE", path: "/v1/users/me", accessToken });
    return { appleManualUnlinkRequired: r?.apple_manual_unlink_required === true };
  }

  /** 접속 토큰이 거절되면(만료 · 탈퇴 · 정지) 세션이 끝난 것으로 본다 */
  private async authed<T>(request: Parameters<BackendApiClient["call"]>[0]): Promise<T> {
    try {
      return await this.api.call<T>(request);
    } catch (e) {
      if (e instanceof AccountRejectedError && (e.code === "unauthorized" || e.code === "account_revoked")) throw new SessionEndedError();
      throw e;
    }
  }
}

function toLogin(wire: LoginWire): BackendLogin {
  return { accessToken: wire.access_token, refreshToken: wire.refresh_token, expiresInSec: wire.expires_in, nextStep: wire.next_step ?? null, nickname: wire.user?.nickname || null };
}
