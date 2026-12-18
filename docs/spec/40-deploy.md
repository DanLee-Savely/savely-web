# 40 · 프로젝트 생성과 배포

> 명령어의 세부 옵션은 도구 버전에 따라 바뀔 수 있다. 실행 전에 각 도구의 공식 문서를 확인하고, 다르면 공식 문서를 따른다.

## 0. 시작 전 (사용자가 직접)
- 저장소 폴더의 수업 실습 파일을 정리한다(`codeit-it-5th-basic/`, `main.js`, `package.json`, `package-lock.json`, `node_modules/`).
  - 이 파일들이 남아 있으면 Next.js 프로젝트 생성 · 병합 시 충돌한다.
- 남겨 둘 것: `CLAUDE.md`, `.claude/`, `docs/`, `scripts/`, `README.md`, `.gitignore`, `.git/`

## 1. Next.js 프로젝트 생성 (임시 폴더에 만든 뒤 병합)
- 이유: 저장소에 이미 문서가 있어서, 프로젝트 생성 도구가 「빈 폴더가 아님」으로 멈출 수 있다.
- **방법 A (권장) — Cloudflare 공식 생성 도구 사용:** Next.js와 OpenNext 설정을 함께 만들어 준다(OpenNext 문서 안내)
```bash
cd /tmp
npm create cloudflare@latest -- savely-scaffold --framework=next --platform=workers
#   질문이 나오면: TypeScript · App Router · Tailwind · src/ 사용 · import alias @/* 선택
#   배포 여부를 물으면 「아니오」
```
- **방법 B:** `npx create-next-app@latest`로 만든 뒤 OpenNext 어댑터 안내대로 `@opennextjs/cloudflare`를 추가한다.
- **병합** (기존 문서는 덮어쓰지 않음):
```bash
rsync -a --ignore-existing --exclude .git /tmp/savely-scaffold/ ~/Documents/"savely-web(PC)"/
```
- **.gitignore 병합:** `--ignore-existing` 때문에 기존 `.gitignore`가 유지된다. 생성 도구가 만든 `/tmp/savely-scaffold/.gitignore` 내용을 기존 파일에 합치고, 아래 항목이 있는지 확인한다.
```
node_modules/
.next/
.open-next/
.wrangler/
.env*
.dev.vars
docs/compare/
```
- **shadcn/ui 초기화** (저장소 폴더에서):
```bash
npx shadcn@latest init
npx shadcn@latest add button card dialog sheet input checkbox carousel tooltip
```
- ~~`next.config`에 `basePath: '/home'` 추가~~ → 2026-10-30 basePath 제거, 메인은 `src/app/home/`(00-decisions F8)
- `docs/spec/tokens.css` → `src/styles/tokens.css`로 옮기고 `globals.css`에서 불러온다
- `docs/assets/app/*` → `public/images/app/`, `docs/assets/brand/*` → `public/images/brand/`
  - `next/image`는 정적 import를 쓴다. 문자열 경로를 쓰면 실제 경로(`/home/...`)를 그대로 쓴다

## 2. basePath 검증 (본 구현 전에 먼저) — 2026-10-30 basePath 제거로 더 이상 해당 없음
- 빈 페이지 하나로 Cloudflare에 배포해서 `https://www.savelyglobal.com/home`과 정적 파일(이미지 · CSS · JS)이 정상인지 확인한다.
- 이유: OpenNext 공식 문서에 basePath 지원이 명시돼 있지 않다.
- 실패하면 대안을 사용자와 정한다.
  - 대안 1: 정적 내보내기(`output: 'export'`) + Workers 정적 파일 + API용 Worker
  - 대안 2: `home.savelyglobal.com` 같은 하위 도메인 사용

## 3. Cloudflare (실서비스)
1. **D1 생성:** `npx wrangler d1 create savely-waitlist` → 출력된 `database_id`를 `wrangler.jsonc`의 `d1_databases`에 `binding: "DB"`로 기록한다(`database_id`는 비밀값이 아님)
2. **마이그레이션 적용:** `npx wrangler d1 migrations apply savely-waitlist --remote`
3. **Route 설정:** `wrangler.jsonc`의 `routes`에 `www.savelyglobal.com/home*`와 `www.savelyglobal.com/_next/*`(정적 파일 · 이미지 최적화), 검색엔진용 `/robots.txt` · `/sitemap.xml`(`src/app/robots.ts` · `sitemap.ts`), 기록 체험판 `/app*`(2026-11-10. 정확 일치 `/app`은 쿼리가 붙은 요청을 받지 못해 `*`로 끝냄, 00-decisions M12). 새 경로는 화면이 생길 때 그 경로만 추가한다. 도메인 전체(`/*`)는 다른 용도의 경로가 있을 수 있어 잡지 않는다
   - www 레코드는 Cloudflare 프록시(주황 구름)가 켜져 있어야 한다(Cloudflare 공식 문서)
   - `/app-ads.txt`(광고 판매자 확인 파일, `public/app-ads.txt`)는 라우트를 따로 추가하지 않는다. `/app*`가 이미 받는다(00-decisions F9)
4. **GitHub 자동 배포:** Cloudflare 대시보드 → Workers & Pages → 해당 Worker → Settings → Builds에서 GitHub 저장소 연결 (**사용자가 직접**)
   - 빌드 명령 예: `npx opennextjs-cloudflare build` / 배포 명령 예: `npx opennextjs-cloudflare deploy`
   - 정확한 명령은 생성된 `package.json` 스크립트를 따른다
   - 참고: OpenNext 저장소 이슈 #573 — 배포 명령을 `npm run deploy`로 바꿔 해결한 사례가 있다
5. **루트 리다이렉트:** Cloudflare 대시보드 → Rules → Redirect Rules (**사용자가 직접**)
   - `www.savelyglobal.com/` → `https://www.savelyglobal.com/home` (301)
   - `savelyglobal.com/app-ads.txt` → `https://www.savelyglobal.com/app-ads.txt` (301). 아래 전체 규칙보다 **먼저** 오게 둔다 — AdMob 크롤러는 스토어에 적힌 개발자 웹사이트에서 `www.`를 떼고 루트 도메인에서 이 파일을 찾고, 리다이렉트는 따라간다(00-decisions F9)
   - `savelyglobal.com/*` → `https://www.savelyglobal.com/home` (301)
   - 기존 `survey.savelyglobal.com`은 건드리지 않는다
6. **환경 변수:** `WAITLIST_ALLOWED_ORIGINS` = Vercel 배포 도메인

## 4. Vercel (쓰지 않음 — B6 · M12)
1. Vercel 대시보드에서 GitHub 저장소 `DanLee-Savely/savely-web`을 가져온다 (**사용자가 직접**, GitHub 권한 승인 필요)
2. 환경 변수 `NEXT_PUBLIC_WAITLIST_API_URL=https://www.savelyglobal.com`
3. Vercel 주소도 메인은 `https://<프로젝트>.vercel.app/home`이다. 루트(`/`)는 `next.config`의 `redirects`로 `/home`에 보낸다
4. 확인: 시크릿 창과 모바일에서 페이지 · 이미지 · 인터랙션 · 출시 알림 신청까지 직접 확인한다

## 5. 비밀값 원칙
- API 토큰 · 비밀키는 저장소에 넣지 않는다. 대시보드 환경 변수로 넣는다(**사용자가 직접**).
- 로컬 개발용 비밀값은 `.dev.vars` / `.env.local`(둘 다 `.gitignore`)
- 에이전트는 이 파일들을 읽지 않는다.

## 6. 커스텀 도메인 · 분석
- 커스텀 도메인 연결은 실서비스(Cloudflare)로 충족된다. README에 두 주소를 모두 적는다.
- Vercel Analytics는 선택 사항이다.

## 7. 정적 페이지 캐시와 CPU 한도 (2026-12-18)

**설정:** `open-next.config.ts`에서 OpenNext의 정적 자산 캐시(`staticAssetsIncrementalCache`)와 `enableCacheInterception`을 켠다. 빌드할 때 미리 만든 페이지(`/home` · `/home/privacy` · `/home/delete-account` · `/home/guide` · 가이드 글 · `/sitemap.xml` · `/robots.txt`)를 요청마다 다시 그리지 않고 정적 자산(`cdn-cgi/_next_cache/…`, Worker만 읽을 수 있다)에서 읽어 준다.

- **확인하는 법:** 응답 헤더 `x-opennext-cache: HIT`. 캐시가 없을 때는 `x-nextjs-cache: MISS`였다.
- **캐시는 배포할 때 채워진다.** `npm run deploy`(= `opennextjs-cloudflare build && … deploy`)의 deploy 단계가 `.open-next/cache`를 자산 폴더로 복사한다. 로컬에서 `wrangler dev`로 볼 때는 빌드 뒤에 `npx opennextjs-cloudflare populateCache local`을 먼저 돌린다(`npm run preview`는 알아서 한다).
- **읽기 전용이다.** 재검증(`revalidate` · `revalidatePath` · `revalidateTag`)을 쓰는 페이지가 생기면 R2 · KV 캐시로 바꿔야 한다. PPR을 쓰면 `enableCacheInterception`을 끈다.
- **해당 없는 것:** `/app` 기록 체험판 · `/home/api/waitlist`는 요청마다 그리는 화면 · API라 그대로다.

**왜 (2026-12-18 장애):** 가이드 2차 배포 뒤 실서비스 전체에서 요청의 17~45%가 500이 됐다. 직전 버전으로 되돌려도 같았다 — 빌드 내용이 아니라 구조의 문제였다. `wrangler tail --format json`으로 확인한 것:

| 본 것 | 값 |
|---|---|
| 페이지 한 번 그리는 데 쓰는 CPU (200 응답) | 중앙값 35~70ms, 인스턴스의 첫 요청은 600~850ms |
| `outcome: exceededCpu` (503)로 끊긴 요청의 CPU | 11~39ms — Worker CPU 한도가 10ms 안팎이다(무료 요금제 한도와 같다. 요금제는 대시보드에서 확인할 것) |
| 500 응답의 CPU | 6ms — 그리기 전에 실패한다 |
| 500의 로그 문구 | `This promise was created by a request that has since ended, so it can never settle` |

1. 캐시가 없어서(`x-nextjs-cache: MISS`) 정적인 페이지도 요청마다 서버에서 그렸고, 그 CPU가 한도의 몇 배였다.
2. 한도에 걸린 요청은 도중에 끊긴다(`exceededCpu`).
3. Next.js는 같은 페이지 요청을 묶으려고 진행 중인 작업을 맵에 넣어 두는데(`next/dist/lib/batcher.js`의 `pending`), 요청이 끊기면 지우는 코드(`finally`)가 실행되지 않는다. 같은 Worker 인스턴스로 오는 같은 페이지 요청은 그 죽은 약속을 기다리다 500이 된다.

- 배포 직후(새 인스턴스)에는 멀쩡하다가 시간이 지나며 늘어난다. 연달아 보내는 요청으로는 잘 안 잡히고 **3초 간격**으로 재야 보인다.
- 로컬 `wrangler dev`에는 CPU 한도가 없어 재현되지 않는다.
- 실서비스에 자동 점검(Playwright)을 몰아 돌리면 CPU 초과가 크게 늘어난다 — **실서비스 확인은 요청을 몰아 보내지 않는다.**
- 호환 플래그 `no_handle_cross_request_promise_resolution`은 원인(끊긴 요청)을 없애지 못해 쓰지 않았다.

**고친 뒤 (2026-12-18 19:01 배포, Worker 버전 `0c3439a8-…`)** — 같은 방식(3초 간격)으로 쟀다.

| 본 것 | 고치기 전 | 고친 뒤 |
|---|---|---|
| 500 비율 (3초 간격) | 2차 배포본 37~55% · 되돌린 버전 17% | 230번 중 0번 |
| `exceededCpu` | 로그 102건 중 4건 · 293건 중 29건 | 453건 중 0건 |
| `/home` CPU (중앙값) | 65~69ms | 8~9ms |
| 처리방침 · 가이드 목록 · 글 CPU (중앙값) | 34~41ms | 3~4ms |
| 응답 헤더 | `x-nextjs-cache: MISS` | `x-opennext-cache: HIT` |

**남은 위험 (대표 결정 필요)**

- `/app` 체험판은 요청마다 그려서 지금도 CPU를 많이 쓴다(고친 뒤 로그 15건의 중앙값 208ms · 최대 458ms). 이번 측정 동안 끊긴 요청은 없었지만, 방문이 늘면 같은 한도에 걸릴 수 있다. 앞으로 붙을 로그인 뒤 화면도 같다.
- `/home`은 중앙값 8~9ms로 한도 가까이에 있다(86건 중 26건이 10ms를 넘었다).
- Workers 유료 요금제(CPU 한도가 크게 늘어난다)를 오픈베타 전에 검토한다. 요금제가 무료인지는 대시보드에서 확인하지 못했다.
