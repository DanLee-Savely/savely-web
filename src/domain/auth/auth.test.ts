import { describe, expect, it } from "vitest";
import { AuthSession } from "./AuthSession";
import { LoginExpiredError, LoginStateMismatchError } from "./errors";
import { Nickname, NicknameEmptyError, NicknameTooLongError } from "./Nickname";
import { OAuthTransaction, type RandomSource } from "./OAuthTransaction";
import { ReturnPath } from "./ReturnPath";
import { blocksWeb, signupStepFrom } from "./SignupStep";

let n = 0;
const random: RandomSource = { token: (bytes) => `r${bytes}-${++n}`.padEnd(bytes, "x") };
const at = (iso: string) => new Date(iso);

describe("ReturnPath — 열린 리다이렉트 방지", () => {
  it.each(["/app", "/app/account", "/app?chat=1", "/app/records/1/edit"])("%s 는 그대로", (p) => expect(ReturnPath.of(p).toString()).toBe(p));
  it.each(["//evil.com", "https://evil.com", "/home", "/apple", "/app\\..", "/\\evil.com", "/app/\u0000x", "", null])("%s 는 /app 으로", (p) =>
    expect(ReturnPath.of(p as string | null).toString()).toBe("/app"),
  );
});

describe("OAuthTransaction — 시작 기록과 돌아온 응답 대조", () => {
  const tx = OAuthTransaction.start("kakao", random, at("2026-12-04T00:00:00Z"), "/app/account");

  it("state · provider 가 같고 10분 안이면 통과", () => {
    expect(() => tx.verify("kakao", tx.state, at("2026-12-04T00:09:59Z"))).not.toThrow();
  });
  it("state 가 다르거나 없으면 거절(로그인 CSRF)", () => {
    expect(() => tx.verify("kakao", tx.state + "x", at("2026-12-04T00:01:00Z"))).toThrow(LoginStateMismatchError);
    expect(() => tx.verify("kakao", null, at("2026-12-04T00:01:00Z"))).toThrow(LoginStateMismatchError);
  });
  it("다른 제공자로 돌아오면 거절", () => {
    expect(() => tx.verify("google", tx.state, at("2026-12-04T00:01:00Z"))).toThrow(LoginStateMismatchError);
  });
  it("10분이 지나면 다시 시작", () => {
    expect(() => tx.verify("kakao", tx.state, at("2026-12-04T00:10:01Z"))).toThrow(LoginExpiredError);
  });
  it("쿠키로 갔다 와도 같다. 모양이 틀리면 null", () => {
    const back = OAuthTransaction.fromJSON(JSON.parse(JSON.stringify(tx.toJSON())));
    expect(back?.nonce).toBe(tx.nonce);
    expect(back?.returnTo).toBe("/app/account");
    expect(OAuthTransaction.fromJSON({ ...tx.toJSON(), p: "naver" })).toBeNull();
    expect(OAuthTransaction.fromJSON("x")).toBeNull();
  });
  it("돌아갈 주소가 위험하면 /app 으로 바꿔 둔다", () => {
    expect(OAuthTransaction.start("google", random, at("2026-12-04T00:00:00Z"), "//evil.com").returnTo).toBe("/app");
  });
});

describe("AuthSession", () => {
  const s = AuthSession.fromTokens("a", "r", 900, at("2026-12-04T00:00:00Z"));
  it("만료 1분 전부터 갱신이 필요하다", () => {
    expect(s.needsRefresh(at("2026-12-04T00:13:59Z"))).toBe(false);
    expect(s.needsRefresh(at("2026-12-04T00:14:00Z"))).toBe(true);
  });
  it("쿠키 값 왕복 · 깨진 값은 null", () => {
    expect(AuthSession.fromJSON(s.toJSON())?.refreshToken).toBe("r");
    expect(AuthSession.fromJSON({ a: "", r: "r", e: 1 })).toBeNull();
  });
});

describe("Nickname · SignupStep", () => {
  it("앞뒤 공백을 떼고 1~20자", () => {
    expect(Nickname.create("  단단 ").toString()).toBe("단단");
    expect(() => Nickname.create("   ")).toThrow(NicknameEmptyError);
    expect(() => Nickname.create("가".repeat(21))).toThrow(NicknameTooLongError);
  });
  it("웹은 닉네임 · 동의만 막고, 온보딩(앱 소개)은 막지 않는다", () => {
    expect(signupStepFrom("onboarding")).toBe("onboarding");
    expect(signupStepFrom("weird")).toBe("home");
    expect(blocksWeb("nickname")).toBe(true);
    expect(blocksWeb("consent")).toBe(true);
    expect(blocksWeb("onboarding")).toBe(false);
  });
});
