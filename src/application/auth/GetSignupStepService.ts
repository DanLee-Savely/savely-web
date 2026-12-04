import type { AccountGateway } from "@/domain/auth/ports";
import type { SignupStep } from "@/domain/auth/SignupStep";

// 지금 어느 가입 단계인가 — 서버가 준 값으로만 판정한다(앱 funnel_api currentStep 과 같은 순서)
// 서버는 next_step 을 로그인 응답에만 싣는다. 한 단계를 마칠 때마다 같은 근거를 다시 읽는다
export class GetSignupStepService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(accessToken: string): Promise<SignupStep> {
    const me = await this.gateway.profile(accessToken);
    if (!me.nickname) return "nickname";
    const consents = await this.gateway.consents(accessToken);
    if (!consents.allRequiredGranted) return "consent";
    if (!me.onboardingCompletedAt) return "onboarding";
    return "home";
  }
}
