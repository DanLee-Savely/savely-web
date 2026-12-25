import { describe, expect, it } from "vitest";
import type { Clock } from "@/domain/record/Clock";
import { AuthSession } from "@/domain/auth/AuthSession";
import { RequiredConsentMissingError, type ConsentCode } from "@/domain/auth/ConsentItem";
import { LoginExpiredError, LoginStateMismatchError, ProviderLoginFailedError } from "@/domain/auth/errors";
import { OAuthTransaction } from "@/domain/auth/OAuthTransaction";
import type { AccountGateway, AccountProfile, BackendLogin, ConsentState, OAuthProviderClient, WebDeviceInfo } from "@/domain/auth/ports";
import { CompleteLoginService } from "./CompleteLoginService";
import { GetSignupStepService } from "./GetSignupStepService";
import { RefreshSessionService } from "./RefreshSessionService";
import { SaveConsentsService } from "./SaveConsentsService";

const now = new Date("2026-12-04T00:00:00Z");
const clock: Clock = { now: () => now };
const device: WebDeviceInfo = { device_id: "d", platform: "web", os_version: "macOS", app_version: "0.1.0" };
const login: BackendLogin = { accessToken: "acc", refreshToken: "ref", expiresInSec: 900, nextStep: "nickname", nickname: null };

class FakeGateway implements AccountGateway {
  calls: unknown[] = [];
  profileValue: AccountProfile = { nickname: "단단", onboardingCompletedAt: null, authProviders: ["kakao"] };
  consentValue: ConsentState = { allRequiredGranted: true, granted: {} };
  async socialLogin(input: unknown): Promise<BackendLogin> { this.calls.push(["socialLogin", input]); return login; }
  async refresh(input: unknown): Promise<BackendLogin> { this.calls.push(["refresh", input]); return { ...login, accessToken: "acc2", refreshToken: "ref2" }; }
  async logout(): Promise<void> {}
  async profile(): Promise<AccountProfile> { return this.profileValue; }
  async consents(): Promise<ConsentState> { return this.consentValue; }
  async saveNickname(): Promise<void> {}
  async saveConsents(_t: string, granted: Record<ConsentCode, boolean>): Promise<void> { this.calls.push(["saveConsents", granted]); }
  async closeAccount(): Promise<{ appleManualUnlinkRequired: boolean }> { return { appleManualUnlinkRequired: false }; }
}

const provider: OAuthProviderClient = {
  provider: "kakao",
  authorizeUrl: async () => "https://kauth.kakao.com/oauth/authorize",
  idToken: async () => "kakao-id-token",
};

const tx = OAuthTransaction.start("kakao", { token: (b) => "t".repeat(b) }, now, "/app/account");

describe("CompleteLoginService", () => {
  it("시작 기록의 nonce 와 웹 기기 정보로 social-login 을 부르고 세션 · 다음 단계를 준다", async () => {
    const gw = new FakeGateway();
    const r = await new CompleteLoginService([provider], gw, clock).execute({
      provider: "kakao",
      callback: { state: tx.state, code: "c", idToken: null, error: null },
      transaction: tx,
      device,
    });
    expect(gw.calls[0]).toEqual(["socialLogin", { provider: "kakao", idToken: "kakao-id-token", nonce: tx.nonce, device }]);
    expect(r.session.accessToken).toBe("acc");
    expect(r.step).toBe("nickname");
    expect(r.session.ready).toBe(false); // 닉네임이 남았다 — 기록 화면은 아직 열지 않는다
    expect(r.returnTo).toBe("/app/account");
  });

  it("시작 기록이 없으면(쿠키 만료 · 다른 브라우저) 서버를 부르지 않는다", async () => {
    const gw = new FakeGateway();
    const run = new CompleteLoginService([provider], gw, clock).execute({ provider: "kakao", callback: { state: "x", code: "c", idToken: null, error: null }, transaction: null, device });
    await expect(run).rejects.toThrow(LoginExpiredError);
    expect(gw.calls).toEqual([]);
  });

  it("state 가 다르면 거절, 제공자가 오류를 돌려주면 실패", async () => {
    const s = new CompleteLoginService([provider], new FakeGateway(), clock);
    await expect(s.execute({ provider: "kakao", callback: { state: "bad", code: "c", idToken: null, error: null }, transaction: tx, device })).rejects.toThrow(LoginStateMismatchError);
    await expect(s.execute({ provider: "kakao", callback: { state: tx.state, code: null, idToken: null, error: "access_denied" }, transaction: tx, device })).rejects.toThrow(ProviderLoginFailedError);
  });
});

describe("RefreshSessionService", () => {
  it("아직 여유가 있으면 서버를 부르지 않는다", async () => {
    const gw = new FakeGateway();
    const r = await new RefreshSessionService(gw, clock).execute(AuthSession.fromTokens("a", "r", 900, now), "d");
    expect(r.refreshed).toBe(false);
    expect(gw.calls).toEqual([]);
  });
  it("곧 만료면 갱신하고 회전된 새 토큰을 준다", async () => {
    const gw = new FakeGateway();
    const r = await new RefreshSessionService(gw, clock).execute(AuthSession.fromTokens("a", "r", 30, now, { ready: true, nickname: "단단" }), "d");
    expect(gw.calls[0]).toEqual(["refresh", { refreshToken: "r", deviceId: "d" }]);
    expect(r.session.refreshToken).toBe("ref2");
    expect([r.session.ready, r.session.nickname]).toEqual([true, "단단"]); // 갱신해도 닉네임 · ready 는 그대로
  });
});

describe("SaveConsentsService", () => {
  it("필수 셋 중 하나라도 빠지면 보내지 않는다", async () => {
    const gw = new FakeGateway();
    await expect(new SaveConsentsService(gw).execute("t", new Set(["TERMS_OF_SERVICE", "PRIVACY_POLICY"]))).rejects.toThrow(RequiredConsentMissingError);
    expect(gw.calls).toEqual([]);
  });
  it("여섯 항목을 모두 보낸다 — 끈 선택 항목도 false 로", async () => {
    const gw = new FakeGateway();
    await new SaveConsentsService(gw).execute("t", new Set(["TERMS_OF_SERVICE", "PRIVACY_POLICY", "AGE_14_OVER", "RESEARCH", "MADE_UP"]));
    expect(gw.calls[0]).toEqual([
      "saveConsents",
      { TERMS_OF_SERVICE: true, PRIVACY_POLICY: true, AGE_14_OVER: true, MARKETING: false, RESEARCH: true, DATA_ANALYTICS: false },
    ]);
  });
});

describe("GetSignupStepService — 앱과 같은 순서", () => {
  it("닉네임 → 필수 동의 → 온보딩 → 홈", async () => {
    const gw = new FakeGateway();
    const s = new GetSignupStepService(gw);
    gw.profileValue = { nickname: null, onboardingCompletedAt: null, authProviders: [] };
    expect((await s.execute("t")).step).toBe("nickname");
    gw.profileValue = { nickname: "단단", onboardingCompletedAt: null, authProviders: [] };
    gw.consentValue = { allRequiredGranted: false, granted: {} };
    expect((await s.execute("t")).step).toBe("consent");
    gw.consentValue = { allRequiredGranted: true, granted: {} };
    expect((await s.execute("t")).step).toBe("onboarding");
    gw.profileValue = { nickname: "단단", onboardingCompletedAt: "2026-12-01T00:00:00Z", authProviders: [] };
    expect(await s.execute("t")).toEqual({ step: "home", nickname: "단단" });
  });
});
