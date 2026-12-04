// 가입 단계 — 서버 next_step 과 같은 값. 판정 순서가 곧 단계 순서다(닉네임 → 필수 동의 → 온보딩 → 홈)
export type SignupStep = "nickname" | "consent" | "onboarding" | "home";

export function signupStepFrom(code: string | null | undefined): SignupStep {
  return code === "nickname" || code === "consent" || code === "onboarding" ? code : "home";
}

/**
 * 웹이 막아 세우는 단계. 온보딩(앱 소개 슬라이드)은 앱에만 있다 — 웹은 막지 않고, 완료로 표시하지도 않는다.
 * 웹에서 완료로 표시하면 나중에 앱을 처음 켠 사람이 앱 소개를 못 보고 지나간다.
 */
export function blocksWeb(step: SignupStep): step is "nickname" | "consent" {
  return step === "nickname" || step === "consent";
}
