import { OPTIONAL_CONSENTS, REQUIRED_CONSENTS, RequiredConsentMissingError, type ConsentCode } from "@/domain/auth/ConsentItem";
import type { AccountGateway } from "@/domain/auth/ports";

// 동의 저장 — 필수 셋이 모두 켜져 있어야 보낸다. 선택 셋은 켠 것 · 끈 것을 모두 보낸다(서버가 끈 것도 기록한다)
export class SaveConsentsService {
  constructor(private readonly gateway: AccountGateway) {}

  async execute(accessToken: string, checked: ReadonlySet<string>): Promise<void> {
    if (!REQUIRED_CONSENTS.every((code) => checked.has(code))) throw new RequiredConsentMissingError();
    const granted = Object.fromEntries(
      [...REQUIRED_CONSENTS, ...OPTIONAL_CONSENTS].map((code) => [code, checked.has(code)]),
    ) as Record<ConsentCode, boolean>;
    await this.gateway.saveConsents(accessToken, granted);
  }
}
