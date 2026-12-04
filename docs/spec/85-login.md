# 85 웹 로그인 (오픈베타) — v1.0 (2026-12-04)

웹은 모바일 앱의 PC 버전이다(루트 CLAUDE.md §2). 오픈베타부터 웹도 **앱과 같은 계정**으로 로그인한다(대표 2026-12-03).
로그인하지 않은 사람에게는 지금의 공개 체험판(`/app`, D1)을 그대로 둔다.

이 문서는 **5-1 로그인 기반**의 설계다. 기록 · 하루 마무리 · SVX · 고정지출을 서버 데이터로 바꾸는 일은 5-2 이후(§9).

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
| `__Host-sv_session` | access · refresh · access 만료 시각 — AES-256-GCM 봉인 | HttpOnly · Secure · SameSite=Lax · 14일 |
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

1. **5-2(기록)를 붙이기 전에는 배포하지 않는다** — 로그인해도 체험판 데이터가 보이면 헷갈린다.
2. 운영 백엔드(AWS)가 떠 있어야 한다.
3. **약관 · 개인정보처리방침 본문** — 동의 화면에 전문 링크가 아직 없다(사업자등록 뒤 작성, 대표 2026-12-04). 배포 전 반드시 연결한다.
4. 백엔드: Terraform 에 `EDGE_PROXY_SECRET`, 시크릿 `KAKAO_APP_KEYS` 에 REST API 키 · `apple-client-ids` 에 `com.savely.web`.
5. Worker 비밀 값 넣기(`wrangler secret put …`) — 대표가 직접.

## 9. 다음 단계

| 단계 | 내용 |
|---|---|
| 5-2 기록 | 로그인 상태면 서버 기록(`client_id` · 커서 「더 보기」 · 지운 표시 · 정산 끝난 날 409 · 30일 창 · 사진 없음 · 등록 카드 ID). 홈 · 달력 · 리포트는 월 기록을 받아 계산(`InMemoryRecordStatsReader` 꼴). 체험판 안내 띠는 로그인하면 숨김 |
| 5-3 하루 마무리 · SVX | 정산(날짜별 고정 멱등 키 — 앱과 같은 방식) · SVX 잔액 · 내역 |
| 5-4 고정지출 · 카드 · 대화로 기록하기 | 서버 `/v1/recurring-items` · 등록 카드 · 대화 저장 대상을 서버로 |
