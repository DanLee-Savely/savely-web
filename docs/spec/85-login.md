# 85 웹 로그인 (오픈베타) — v1.3 (2026-12-04)

웹은 모바일 앱의 PC 버전이다(루트 CLAUDE.md §2). 오픈베타부터 웹도 **앱과 같은 계정**으로 로그인한다(대표 2026-12-03).
로그인하지 않은 사람에게는 지금의 공개 체험판(`/app`, D1)을 그대로 둔다.

이 문서는 **5-1 로그인 기반** · **5-2 기록**(§10) · **5-3 하루 마무리 · SVX**(§11) · **5-4 고정지출 · 카드**(§12)의 설계다.

## 1. 구조

```
브라우저 ──(세션 쿠키만)──▶ 웹 Worker(/app/*) ──(Bearer + 공유 비밀 + 사용자 IP)──▶ api.savelyglobal.com
```

- 브라우저는 백엔드를 직접 부르지 않는다. 백엔드 CORS 는 열지 않는다(백엔드 CLAUDE.md §1-9 · 통합 가이드 3절).
- 토큰(access 15분 · refresh 14일)은 **봉인한 HttpOnly 쿠키**에만 있다. 브라우저 JS 로 내려가지 않는다.
- **`proxy.ts`(미들웨어)를 쓰지 않는다.** OpenNext Cloudflare 1.20.19 + Next 16 에서 `proxy.ts` 가 있으면 화면이 전부 500
  (2026-12-03 관리자 콘솔에서 재현). 로그인 확인은 화면 · 라우트 핸들러 · 서버 액션이 직접 한다(`src/app/app/_auth/server.ts`).

## 2. 로그인 흐름

| 제공자 | 흐름 | Worker 비밀 값 |
|---|---|---|
| 카카오 | 인가 코드 → Worker 가 `kauth.kakao.com/oauth/token` 에서 교환 → ID 토큰(OpenID Connect). `prompt=select_account`(간편로그인 — 저장된 계정이 있으면 계정 선택, 없으면 자동 로그인될 수 있다. 매번 재인증 `login` 은 쓰지 않는다, 대표 2026-12-04) | `KAKAO_CLIENT_SECRET` |
| 구글 | 인가 코드 + PKCE(S256) → Worker 가 교환 → ID 토큰. 범위 `openid` 하나 | `GOOGLE_CLIENT_SECRET` |
| Apple | `response_type=code id_token` + `response_mode=form_post` → Apple 이 ID 토큰을 돌아오는 주소로 POST. 교환 없음 | 없음 |

1. `GET /app/auth/{제공자}/start?next=` — state(24B) · nonce(32B) · PKCE 검증값(48B)을 만들어 **봉인 쿠키 `__Host-sv_oauth`**(10분)에 두고 제공자 화면으로 보낸다.
2. `GET|POST /app/auth/{제공자}/callback` — 쿠키의 기록과 state · 제공자 · 시각을 대조(10분) → 쿠키를 지움(한 번만 쓴다) → ID 토큰 →
   백엔드 `POST /v1/auth/social-login { provider, id_token, nonce, device_info }` → 세션 쿠키 → 다음 단계로 303.
3. 다음 단계(서버 `next_step`): `nickname` → `/app/signup/nickname`, `consent` → `/app/signup/consent`, 그 밖은 처음 가려던 곳.
   **온보딩(앱 소개 슬라이드)은 웹에서 막지도, 완료로 표시하지도 않는다** — 웹에서 완료로 표시하면 앱을 처음 켠 사람이 앱 소개를 못 본다.

- nonce: 웹은 서버가 필수로 요구한다(없으면 400). 세 제공자 모두 nonce 원문이 ID 토큰 클레임에 그대로 들어가고 서버가 대조한다.
- 이름 · 이메일은 받지도 보내지도 않는다. 서버는 서명을 검증한 ID 토큰만 믿는다.
- 돌아갈 주소(`next`)는 `/app` 아래 같은 사이트 경로만(`ReturnPath` — `//evil.com` · `/\evil.com` · 제어 문자 · `/home` 등은 `/app`).

## 3. 세션 · 쿠키

| 쿠키 | 값 | 속성 |
|---|---|---|
| `__Host-sv_session` | access · refresh · access 만료 시각 · 닉네임 · 가입 단계를 마쳤는가(ready) — AES-256-GCM 봉인 | HttpOnly · Secure · SameSite=Lax · 14일 |
| `__Host-sv_oauth` | 로그인 기록(state · nonce · PKCE · 돌아갈 곳) — 봉인 | HttpOnly · Secure · **SameSite=None**(Apple form_post 가 다른 사이트 POST) · 10분 |
| `__Host-sv_device` | 이 브라우저의 기기 ID(UUID v4) — `device_info.device_id` | HttpOnly · Secure · SameSite=Lax · 400일 |

- 봉인: `AesGcmCookieSealer`, 키 `SESSION_SECRET`(base64 32바이트). 쿠키 이름을 AAD 로 묶어 한 쿠키 값을 다른 쿠키에 옮겨 넣으면 열리지 않는다.
  **키를 바꾸면 모든 세션이 끊긴다**(다시 로그인).
- **KV 를 쓰지 않는다.** 값이 늦게 퍼지는 저장소라 refresh 회전과 충돌하고, 최악에는 서버의 재사용 탐지가 그 사용자의 모든 세션을 끊는다.
- 갱신: 화면 렌더링 중에는 쿠키를 쓸 수 없다. access 만료 1분 전부터 화면은 `/app/auth/refresh?next=` 를 거쳐 돌아온다(라우트 핸들러가 갱신 · 쿠키 쓰기).
  서버 액션은 그 자리에서 갱신해 쿠키에 쓴다(`actionSession`).
- 경합: 탭 여러 개가 동시에 갱신하면 진 쪽은 `refresh_token_superseded` — 세션을 지우지 않고 그대로 돌아간다(브라우저는 이긴 쪽이 쓴 새 쿠키를 이미 갖고 있다).
  ⚠ 이긴 쪽 응답이 끝내 도착하지 않으면 진 쪽이 옛 토큰으로 계속 돌다 10초가 지나 서버가 「재사용」으로 보고 모든 세션을 끊을 수 있다 — 드문 경우라 베타는 그대로 둔다.
- 세션 끝(`refresh_token_invalid` · `unauthorized` · `account_revoked`) → 쿠키를 지우고 로그인 화면(「로그인이 만료되었어요」).
- 닉네임 · ready 는 서버 값의 **사본**이다 — 화면마다 서버에 묻지 않으려고 쿠키에 둔다. 로그인 · 닉네임 · 동의 저장 때 서버에 단계를 다시 물어 고친다.
  화면 렌더링 중 사본이 틀린 것이 드러나면(ready 가 꺼짐 · 서버가 `consent_required` · 토큰 거절) `/app/auth/sync?next=` 가 다시 묻고 쿠키를 고친 뒤 동의 화면 · 로그인 · `next` 로 보낸다.

## 4. 백엔드 호출

- `BackendApiClient` 가 모든 요청에 `X-Savely-Edge-Secret`(=`EDGE_PROXY_SECRET`) + `X-Savely-Client-IP`(=`CF-Connecting-IP`)를 붙인다.
  비밀이 맞을 때만 백엔드가 사용자 IP 를 믿는다(백엔드 `edge-client-ip.middleware.ts`). 비밀이 없으면 두 헤더 모두 보내지 않는다.
- 기기 정보: `{ device_id, platform: 'web', os_version: OS 이름(iOS · Android · Windows · macOS · ChromeOS · Linux · web), app_version: '0.1.0' }`.
  서버 DTO 가 strict 라 키를 늘리지 않는다. OS 버전 · 기종은 보내지 않는다(기기 지문을 늘리지 않는다).
- **Apple 인가 코드는 웹에서 보내지 않는다** — 백엔드가 아직 받지 않는다(400, 백엔드 §1-12). 그래서 웹 Apple 가입자는 탈퇴 때 서버가 Apple 연결을 끊지 못하고,
  로그인 화면이 「Apple 계정 설정에서 직접 해제」를 안내한다(`apple_manual_unlink_required`). 자동 해제는 백엔드가 웹 redirect_uri 를 받도록 고친 뒤 연다.

## 5. 설정

| 이름 | 종류 | 값 |
|---|---|---|
| `KAKAO_REST_API_KEY` | vars(공개) | 카카오 REST API 키 — 인가 주소의 client_id 로 브라우저에 보인다. 클라이언트 시크릿을 켜 두어 이것만으로는 토큰을 바꿀 수 없다 |
| `GOOGLE_WEB_CLIENT_ID` | vars(공개) | 구글 웹 애플리케이션 클라이언트 ID |
| `APPLE_SERVICES_ID` | vars(공개) | `com.savely.web` |
| `SESSION_SECRET` | secret | `openssl rand -base64 32` |
| `EDGE_PROXY_SECRET` | secret | 백엔드 `EDGE_PROXY_SECRET` 과 같은 값(32자 이상) |
| `KAKAO_CLIENT_SECRET` · `GOOGLE_CLIENT_SECRET` | secret | 각 콘솔에서 |
| `API_BASE_URL` | secret 칸 | 비밀은 아니지만 로컬(`http://localhost:3000`)과 운영(`https://api.savelyglobal.com`)이 달라 `.dev.vars` 로 바꿀 수 있게 secrets 에 둔다 |

- `SESSION_SECRET` · `API_BASE_URL` 이 없으면 로그인을 켜지 않는다(사이드바 버튼 없음). 제공자는 비밀 값이 있는 것만 켠다.
- 백엔드에도 넣는다: `KAKAO_APP_KEYS` 에 REST API 키(웹 카카오 ID 토큰의 aud), `APPLE_CLIENT_IDS` 에 `com.savely.web`, `EDGE_PROXY_SECRET`(Terraform 에 아직 없다).

**콘솔 등록(돌아오는 주소 = `{사이트}/app/auth/{제공자}/callback`)**
- 카카오: 플랫폼 Web 사이트 도메인(`https://www.savelyglobal.com`, 개발 `http://localhost:3002`) · Redirect URI 두 주소 · 클라이언트 시크릿 켬
- 구글 웹 클라이언트: 승인된 리디렉션 URI 두 주소
- Apple Services ID: 도메인 `www.savelyglobal.com` · Return URL `https://www.savelyglobal.com/app/auth/apple/callback` — **localhost 를 받지 않아 배포 주소에서만 시험된다**

## 6. 화면

| 경로 | 내용 |
|---|---|
| `/app/login` | 켜진 제공자 버튼 · `?error=` · `?notice=` 안내 · 「체험판에 적은 기록은 계정으로 옮겨지지 않아요」. 이미 로그인했으면 `next` 로 |
| `/app/signup/nickname` | 1~20자(금칙어는 서버가 판정해 문장을 돌려준다) |
| `/app/signup/consent` | 필수 셋(이용약관 · 개인정보 · 만 14세) · 선택 셋 — 필수와 선택을 나눈다. 선택은 처음에 꺼져 있다. 여섯 항목 모두 보낸다(끈 것도) |
| `/app/account` | 가입 단계를 다 마친 계정만. 닉네임 · 연결된 로그인 · 로그아웃 · 계정 삭제(확인란) |
| 사이드바 | 아래쪽(좁은 화면은 위쪽 막대 오른쪽): 「로그인」 또는 「내 계정」. 로그인 상태는 쿠키만 본다(서버에 묻지 않는다) |
| `/home` 상단 | 「출시 알림 신청」 옆 「로그인」(넓은 화면) · 메뉴 시트 안(좁은 화면). 「출시 알림 신청」은 이후 오픈베타 참여 링크로 바뀐다(대표 2026-12-04) |

문구: `src/content/auth.content.ts`. 로그인 후 화면이라 포인트는 **SVX**(00-decisions L3). 동의 항목 이름 · 설명은 앱과 같다.

## 7. 보안 점검

| 위협 | 방어 |
|---|---|
| 로그인 CSRF(남의 계정으로 로그인시키기) | state 를 봉인 쿠키와 대조, 10분, 한 번 쓰면 지움 |
| 가로챈 ID 토큰 재전송 | nonce(서버 대조) |
| 인가 코드 가로채기(구글) | PKCE S256 |
| 열린 리다이렉트 | `ReturnPath` 가 `/app` 아래만 |
| 세션 쿠키 탈취 · 위조 | HttpOnly · Secure · `__Host-` · AES-GCM 봉인(쿠키 이름 AAD) |
| 다른 사이트에서 폼 보내기 | 서버 액션은 Next 의 출처 검사, 세션 쿠키는 SameSite=Lax |
| 요청 제한이 웹 사용자 전체에 함께 걸림 | 공유 비밀 + 사용자 IP 헤더 |
| 로그에 민감 정보 | 제공자 · 오류 종류만(토큰 · 코드 · 이메일 · 비밀 금지) |

## 8. 배포 전 남은 것 (5-1 만으로는 배포하지 않는다)

1. ~~5-2(기록)를 붙이기 전에는 배포하지 않는다~~ — 5-2 완료(§10).
2. 운영 백엔드(AWS)가 떠 있어야 한다. 백엔드 PR #24(월 목록 커서 수정)가 먼저 들어가야 한다 — 없으면 한 달 100건이 넘을 때 목록 · 집계에서 기록이 빠진다.
3. **약관 · 개인정보처리방침 본문** — 동의 화면에 전문 링크가 아직 없다(사업자등록 뒤 작성, 대표 2026-12-04). 배포 전 반드시 연결한다.
4. 백엔드: Terraform 에 `EDGE_PROXY_SECRET`, 시크릿 `KAKAO_APP_KEYS` 에 REST API 키 · `apple-client-ids` 에 `com.savely.web`.
5. Worker 비밀 값 넣기(`wrangler secret put …`) — 대표가 직접.

## 9. 다음 단계

| 단계 | 내용 |
|---|---|
| ~~5-2 기록~~ | 완료 — §10 |
| ~~5-3 하루 마무리 · SVX~~ | 완료 — §11 |
| ~~5-4 고정지출 · 카드~~ | 완료 — §12 |

## 10. 5-2 기록 — 로그인하면 서버 기록 (2026-12-04)

로그인했고 가입 단계(닉네임 · 필수 동의)를 마쳤으면 `/app` 의 기록 · 홈 · 달력 · 리포트 · 대화로 기록하기가 **그 계정의 서버 기록**을 쓴다. 아니면 지금의 공개 체험판(D1)이다.
고르는 곳은 한 군데다: 화면은 `renderRecords`, 액션은 `actRecords` · `actAssistant`(`src/app/app/_records/server.ts`) → `createRecordsServer(account)` · `createAssistantServer(account)`.

| 항목 | 체험판 | 로그인한 계정 |
|---|---|---|
| 저장소 | D1 · R2 | 백엔드 `/v1/records`(`BackendRecordStore`) |
| 목록 | 쪽 번호 10건 | 달 단위(`?month=`), 50건씩 「더 보기」(`?show=`) — 앱처럼 |
| 홈 · 달력 · 리포트 | D1 SQL 집계 | 걸친 달의 기록을 모두 받아 계산(`ListStatsReader`, 서버 집계 API 없음 — 백엔드 §1-9). 한 요청 안에서 달마다 한 번만 받는다 |
| 사진 | 있음 | 없음(백엔드 §1-9) — 폼에 사진 칸이 없다 |
| 카드 이름 | 직접 입력 | 서버 등록 카드에서 고른다(`/v1/cards?include_inactive=true`). 기록은 `owned_card_id` 로 가리키고 화면은 이름. 등록은 앱 또는 대화로 기록하기(§12) |
| 날짜 | 미래 불가 | 미래 불가 + 30일 전까지(서버 기록 창, 양 끝 포함) |
| 중복 저장 | — | 폼을 열 때 만든 UUID 를 `client_id` 로 — 다시 눌러도 서버에 한 건 |
| 쓰기 제한 | IP 단위(Worker) | 백엔드가 사용자 단위로(분당 30회 · 하루 100건) |
| 대화로 기록하기 | 고정지출 · 카드 등록 | 기록 저장 · 고정지출 · 카드 등록 모두 서버(§12) |
| 위 안내 띠 | 「공개 체험판이에요 …」 | 「{닉네임}님 계정으로 로그인했어요. PC에서 적어도 앱에서 함께 보여요.」(대표 2026-12-04) |

서버 오류 → 화면(`infrastructure/record/backendErrors.ts` 한 곳에서 바꾼다):

| 서버 | 화면 |
|---|---|
| `settled_record_locked` 409 | 「마무리한 날의 기록은 지우거나 날짜를 옮길 수 없어요. 금액은 수정할 수 있어요.」 |
| `daily_record_limit_exceeded` 429 | 「하루에 남길 수 있는 기록 수를 넘었어요.」 |
| `invalid_record_date` | 날짜 칸 「30일이 지난 날짜는 기록할 수 없어요」 |
| `record_not_found` | 없는 기록 안내(체험판과 같다) |
| `consent_required` | `/app/auth/sync` → 동의 화면 |
| `unauthorized` · `account_revoked` | 쿠키를 지우고 로그인 화면 |

- 서버는 카드값 결제처럼 보이는 지출을 상환으로 바꿔 저장할 수 있다(백엔드 §1-3) — 화면은 서버가 돌려준 값을 보여 준다.
- 실기기 확인(2026-12-04): 같은 계정으로 웹에서 적은 기록이 아이폰 앱에 내려오는 것을 확인했다.

## 11. 5-3 하루 마무리 · SVX (2026-12-04)

로그인한 계정만. 앱(기록 탭 · 하루 돌아보기 시트 · 홈 · 지갑)과 같은 규칙 · 같은 문구다. 금액은 모두 서버 값이고 웹은 보상을 계산하지 않는다.

| 자리 | 내용 |
|---|---|
| 달력 칸 | 마무리한 날은 날짜에 도장(채운 원), 완벽한 주는 그 주 일요일 칸에 ★(`GET /v1/settlements?from&to`, ISO 주 → 일요일). 아래 설명 「도장이 찍힌 날은 마무리한 날이에요 · ★ 는 완벽한 주」 |
| 달력 그날 칸 | 「마무리 완료」 / 「마무리 전」 / 「기록 없음」. 기록이 있으면 「하루 돌아보기」, 없으면 「무기록으로 마무리」(2026-12-13 앱과 함께 이름을 바꿨다 — 전에는 「무지출로 마무리」. 조건은 처음부터 기록 0건이다. 지출 없이 수입 · 저축만 적은 날은 일반 마무리다). 오늘은 마무리 시각 전이면 버튼 대신 「하루 마무리는 {시각}부터 …」(기록 없으면 「{시각}부터 무기록으로 마무리」 비활성). 서버가 받지 않는 날(가입 전 등)은 서버 문장 |
| 하루 돌아보기 창 | 수입 · 지출 → 왜 썼나요(지출만) → 그때 기분 → 무엇으로 냈나(카드 이름 우선) → 기록 N건 → 버튼. 버튼은 `GET /v1/settlements/preview` 의 예상: 「마무리하기 · 예상 +N SVX」 / 「마무리하고 완벽한 주 받기」 / 「마무리하기 · 보상 없음」 + 이유 |
| 마무리 | `POST /v1/settlements` `{ settlement_date }` + `Idempotency-Key` = `SettleKey(기기 ID, 날짜)` — 앱 `settle_key.dart` 와 같은 계산(FNV-1a 4회 → UUID v4 꼴). 기기 ID 는 `__Host-sv_device`. 다시 눌러도 처음 결과가 돌아온다 |
| 결과 | 보상이 있으면 창(제목 · +N SVX · 「마무리 X + 완벽한 주 Y」 · 연속 달성 · 이번 주 n/7일), 없으면 한 줄 알림(앱 `_settleMessage` 와 같은 문장). 연속 일수(`/streak`)를 못 읽으면 그 칸 · 구절을 뺀다 |
| 오류 | 서버 한글 문장 그대로. `settlement_already_completed` 는 실패가 아니다 — 알림 후 달력을 다시 읽는다 |
| 홈 맨 위 | 「오늘 마무리 완료 / 마무리 전 / 기록 중 / 기록 전」 · 「N일 연속 달성 중」(0 이면 「오늘 마무리하면 연속 1일째예요」) · 시각이 지났고 아직이면 「마무리하러 가기」(오늘을 고른 달력), 마무리했으면 「내일 마무리는 {시각}부터예요」 |
| 리워드 포인트 `/app/points` | 사이드바 「포인트」(로그인했을 때만). 「내 리워드 포인트」 N SVX · 사용 가능 · 대기 중 · 확인 중 안내 / 이번 달 한도(받은 양 / 상한, 서버 값) / 최근 내역 50건(이름 · 날짜 · 확정 · 대기 중 · 확인 중 · 무효 · 회수). 보여 주기만 한다 |

- **마무리 시각**(대표 2026-12-04): 서버 사용자 설정(`GET /v1/users/me/settings` 의 `settle_reminder_hour · minute`, 기본 21:00)을 읽는다. 서버는 시각을 막지 않는다 — 화면 규칙이다.
  ⚠ 앱은 아직 이 값을 쓰지 않고 기기에 따로 저장한다 — 앱에서 시각을 바꾼 사람은 웹과 다를 수 있다(앱 할 일).
- 문구: `src/content/settle.content.ts`(로그인 후 화면 전용, SVX). 앱 문구의 「(3,000 SVX)」 · 「그날 안에 마무리했다면 70 SVX였어요」는 넣지 않았다 — 웹 문구 규칙 「숫자 비노출」.
- 넣지 않은 것: 앱 보상 창의 「오늘의 금융지식」 한 줄, 연속 달성 상세 화면 · 이번 달 현황 화면, 마무리 알림(앱 기기 알림), AI 리포트 체험권 안내(베타에 꺼져 있다).

## 12. 5-4 고정지출 · 카드 (2026-12-04)

로그인한 계정의 대화로 기록하기가 고정지출 · 카드도 서버에 쓴다. 체험판과 같은 화면 · 같은 문장이고 저장 위치만 다르다.
앱과 같은 서버 목록이라 웹에서 한 것이 앱에도 그대로 보인다.

| 항목 | 로그인한 계정 |
|---|---|
| 고정지출 목록 | `GET /v1/recurring-items/changes`(since 없이, 끝까지)에서 지운 항목을 뺀다 — 따로 목록 API 가 없다 |
| 등록 · 고치기 · 지우기 | `POST`(웹 id 를 `client_id` 로 — 다시 눌러도 하나) · `PATCH`(모든 칸, `null` = 지운다) · `DELETE`. 카드는 이름 ↔ `owned_card_id` |
| 「이번 달은 아니에요」 | 서버 `skipped_month`(`PATCH`) — 앱과 같은 값이라 웹 · 앱 어디서도 그 달에 다시 묻지 않는다. 체험판은 브라우저(K14) |
| 「기록할게요」로 만든 기록 | `recurring_item_id` 로 그 고정지출을 가리킨다(표시 전용 — 앱 월 결산, 백엔드 §1-10). 서버가 받지 않으면(`recurring_item_link_invalid`) 연결 없이 다시 보낸다 |
| 카드 등록 | 「등록하기」 → `POST /v1/cards`(한 장 추가, 같은 이름이면 서버가 그 카드를 살린다). 웹에는 카드 보기 · 삭제 화면이 없다(80 U-W3) |

- **카드를 한 장씩 다루게 바꿨다(대표 2026-12-04, 웹 · 백엔드 · 앱 함께).** 카드 API 가 목록 통째 교체(`PUT`) 뿐이라 웹이 추가한
  카드를 앱이 다음 동기화 때 내렸다. 백엔드에 `POST /v1/cards` · `DELETE /v1/cards/:id` 를 더했고, 앱은 DB v30(카드 지운 표시)과
  함께 한 장씩 맞춘다(지운 카드 알리기 → 올리기 → 서버 목록 받아 합치기).
  ⚠ 옛 방식(`PUT`)을 쓰는 앱 빌드가 남아 있으면 웹 카드를 여전히 내린다 — 출시 전이라 테스트폰만 해당(새 빌드 설치로 해결).
- 5-2 의 「고정지출 · 카드는 앱에서 할 수 있어요」 안내는 지웠다.
