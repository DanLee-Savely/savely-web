---
paths:
  - "src/app/api/**/*"
  - "src/app/privacy/**/*"
  - "src/domain/waitlist/**/*"
  - "src/application/waitlist/**/*"
  - "src/infrastructure/**/*"
  - "migrations/**/*"
  - "wrangler.*"
---

# 출시 알림 · 개인정보 규칙 (상세: docs/spec/30-waitlist.md)

- 저장 항목은 이메일 · 동의 시각 · 신청 시각 · 신청 위치(source)만. IP · User-Agent · 쿠키는 저장하지 않는다.
- 동의(consent)가 `true`가 아니면 저장하지 않는다(400 `CONSENT_REQUIRED`).
- 이미 신청한 이메일도 신규와 같은 성공 응답을 준다(가입 여부 노출 금지).
- 이메일을 로그 · 오류 메시지 · 분석 이벤트 · 응답 본문에 넣지 않는다.
- CORS는 `WAITLIST_ALLOWED_ORIGINS` 허용 목록만 통과시킨다.
- `/home/privacy`의 내용은 실제 저장 방식과 일치해야 한다. 「초안」 표시는 두지 않고, 문장은 합쇼체(~합니다)로 쓴다(2026-12-18 대표 결정, 00-decisions C6).
- 비밀값(API 토큰 등)은 코드 · 저장소에 넣지 않는다. `.env*`, `.dev.vars`는 읽지도 커밋하지도 않는다.
