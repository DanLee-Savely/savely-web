import type { AnalyticsPort } from "@/application/analytics/AnalyticsPort";
import { AssistantFunnel } from "@/application/analytics/AssistantFunnel";
import { HomeFunnel } from "@/application/analytics/HomeFunnel";
import { AnswerRecordQueryService } from "@/application/assistant/AnswerRecordQueryService";
import { GetAssistantEntryService } from "@/application/assistant/GetAssistantEntryService";
import { InterpretSentenceService } from "@/application/assistant/InterpretSentenceService";
import { ListRecurringItemsService, RegisterRecurringItemService, RemoveRecurringItemService, UpdateRecurringItemService } from "@/application/assistant/RecurringItemServices";
import { RegisterCardService } from "@/application/assistant/RegisterCardService";
import { SaveDraftsService } from "@/application/assistant/SaveDraftsService";
import { CreateRecordService } from "@/application/record/CreateRecordService";
import { DeleteRecordService } from "@/application/record/DeleteRecordService";
import { GetHomeSummaryService } from "@/application/record/GetHomeSummaryService";
import { GetMonthCalendarService } from "@/application/record/GetMonthCalendarService";
import { GetMonthlyReportService } from "@/application/record/GetMonthlyReportService";
import { GetRecordService } from "@/application/record/GetRecordService";
import { ListMonthRecordsService } from "@/application/record/ListMonthRecordsService";
import { GetHomeSettleService, GetPointsService, GetSettleCalendarService, SettleDayService } from "@/application/settle/SettleServices";
import { ListRecordsService } from "@/application/record/ListRecordsService";
import { UpdateRecordService } from "@/application/record/UpdateRecordService";
import { RegisterWaitlistService } from "@/application/waitlist/RegisterWaitlistService";
import type { ImageStorage } from "@/domain/record/ImageStorage";
import type { RecordStore } from "@/domain/record/RecordRepository";
import type { RecordStatsReader } from "@/domain/record/RecordStatsReader";
import { AMPLITUDE_API_KEY, AMPLITUDE_DEBUG_PARAM, ANALYTICS_HOSTNAME, GA_DEBUG_PARAM, GOOGLE_TAG_ID, INTERNAL_PARAM, NAVER_ANALYTICS_ID } from "@/lib/analytics/config";
import { AmplitudeAnalytics } from "./analytics/AmplitudeAnalytics";
import { AnalyticsLoader } from "./analytics/AnalyticsLoader";
import { FanoutAnalytics } from "./analytics/FanoutAnalytics";
import { GtagAnalytics, type GtagWindow } from "./analytics/GtagAnalytics";
import { InternalTraffic } from "./analytics/InternalTraffic";
import { NaverAnalyticsScript, type NaverWindow } from "./analytics/NaverAnalyticsScript";
import { NoopAnalytics } from "./analytics/NoopAnalytics";
import { CloseAccountService } from "@/application/auth/CloseAccountService";
import { CompleteLoginService } from "@/application/auth/CompleteLoginService";
import { GetAccountService } from "@/application/auth/GetAccountService";
import { GetSignupStepService } from "@/application/auth/GetSignupStepService";
import { LogoutService } from "@/application/auth/LogoutService";
import { RefreshSessionService } from "@/application/auth/RefreshSessionService";
import { SaveConsentsService } from "@/application/auth/SaveConsentsService";
import { SaveNicknameService } from "@/application/auth/SaveNicknameService";
import { StartLoginService } from "@/application/auth/StartLoginService";
import type { AuthProvider } from "@/domain/auth/AuthProvider";
import type { CookieSealer, OAuthProviderClient } from "@/domain/auth/ports";
import { AesGcmCookieSealer } from "./auth/AesGcmCookieSealer";
import { BackendAccountGateway } from "./auth/BackendAccountGateway";
import { BackendApiClient } from "./auth/BackendApiClient";
import { AppleOAuthClient, GoogleOAuthClient, KakaoOAuthClient } from "./auth/oauthClients";
import { WebCryptoRandom } from "./auth/WebCryptoRandom";
import { WebDeviceInfoFactory } from "./auth/WebDeviceInfoFactory";
import { VisitGate } from "./analytics/VisitGate";
import { D1AssistantUsage } from "./assistant/D1AssistantUsage";
import { D1CardRepository } from "./assistant/D1CardRepository";
import { D1RecurringItemRepository } from "./assistant/D1RecurringItemRepository";
import { OpenAiDraftOrganizer } from "./assistant/OpenAiDraftOrganizer";
import { BackendCardDirectory, type ServerCard } from "./card/BackendCardDirectory";
import { BackendCardRepository } from "./card/BackendCardRepository";
import { BackendRecordStore } from "./record/BackendRecordStore";
import { D1RecordRepository } from "./record/D1RecordRepository";
import { ListStatsReader } from "./record/ListStatsReader";
import { NoImageStorage } from "./record/NoImageStorage";
import { BackendSettlementGateway } from "./settle/BackendSettlementGateway";
import { BackendRecurringItemRepository } from "./recurring/BackendRecurringItemRepository";
import type { RecurringItemRepository } from "@/domain/recurring/RecurringItem";
import { D1RecordStatsReader } from "./record/D1RecordStatsReader";
import { R2ImageStorage } from "./record/R2ImageStorage";
import { SystemClock } from "./record/SystemClock";
import { WriteRateLimiter } from "./record/WriteRateLimiter";
import { D1WaitlistRepository } from "./waitlist/D1WaitlistRepository";
import { InMemoryWaitlistRepository } from "./waitlist/InMemoryWaitlistRepository";
import { RateLimitKey } from "./waitlist/RateLimitKey";
import { WaitlistApiClient } from "./waitlist/WaitlistApiClient";

// 구현체 조립은 이 파일에서만 한다 (CLAUDE.md §5)

// 방문 통계 (90-measurement-search §2-2). ID가 비어 있으면 Noop — 아무것도 불러오지 않고 보내지 않는다.
// ID가 있어도 실서비스 주소에서만 보낸다(개발 서버에서는 `?sv_ga_debug=1`을 붙였을 때만 DebugView로 보낸다).
// 쿠키 · 사이트 저장소를 쓸 수 없는 브라우저와 본인 방문 표시가 있는 브라우저에서는 스크립트를 아예 불러오지 않는다(VisitGate, §2-9)
const browser = (): (Window & GtagWindow & NaverWindow) | null => (typeof window === "undefined" ? null : (window as Window & GtagWindow & NaverWindow));
const search = (): string => browser()?.location.search ?? "";
const onProduction = (): boolean => browser()?.location.hostname === ANALYTICS_HOSTNAME;
const gaDebug = (): boolean => process.env.NODE_ENV === "development" && new URLSearchParams(search()).get(GA_DEBUG_PARAM) === "1";
const ampDebug = (): boolean => process.env.NODE_ENV === "development" && new URLSearchParams(search()).get(AMPLITUDE_DEBUG_PARAM) === "1";
const internalTraffic = new InternalTraffic(INTERNAL_PARAM, () => window.localStorage);
const visitGate = new VisitGate(internalTraffic, { search, cookieEnabled: () => browser()?.navigator.cookieEnabled === true, storage: () => window.localStorage });
const gtagAnalytics = GOOGLE_TAG_ID
  ? new GtagAnalytics({
      tagId: GOOGLE_TAG_ID,
      window: browser,
      enabled: () => (onProduction() || gaDebug()) && visitGate.open,
      debug: gaDebug,
    })
  : null;
const naverAnalytics = NAVER_ANALYTICS_ID ? new NaverAnalyticsScript(NAVER_ANALYTICS_ID, browser) : null;

/**
 * Amplitude (§2-11). 키가 비어 있으면 null.
 * GA4와 같은 조건이다: 실서비스 주소(개발 서버에서는 `?sv_amp_debug=1`을 붙였을 때만) + VisitGate. SDK는 보내도 되는 방문에서만 불러온다.
 * 루트 레이아웃이 페이지를 열 때 켠다 — 화면 진입은 SDK가 스스로 보낸다
 */
export const amplitudeAnalytics = AMPLITUDE_API_KEY
  ? new AmplitudeAnalytics({
      apiKey: AMPLITUDE_API_KEY,
      enabled: () => (onProduction() || ampDebug()) && visitGate.open,
      load: async () => (await import("@amplitude/unified")).createInstance(),
    })
  : null;

/** 이벤트(§2-3)는 켜져 있는 도구 모두로 같은 이름 · 같은 매개변수로 보낸다. 켜진 도구가 없으면 Noop */
const analyticsPorts: AnalyticsPort[] = [gtagAnalytics, amplitudeAnalytics].filter((port) => port !== null);
export const analytics: AnalyticsPort = analyticsPorts.length ? new FanoutAnalytics(analyticsPorts) : new NoopAnalytics();
/** 루트 레이아웃의 스크립트 로더가 쓴다 */
export const analyticsLoader = new AnalyticsLoader(gtagAnalytics, naverAnalytics, visitGate, { onProduction });
/** 소개 사이트 한 페이지의 흐름. 페이지를 열 때마다 새로 만든다. [guideSlug]는 가이드 글 화면일 때만 */
export const createHomeFunnel = (guideSlug: string | null = null): HomeFunnel => new HomeFunnel(analytics, guideSlug);
/** 체험판 대화 패널의 흐름 */
export const assistantFunnel = new AssistantFunnel(analytics);

// 브라우저: 실서비스는 같은 도메인(상대 경로), Vercel 배포본은 실서비스 주소로 보낸다
export const waitlistApiClient = new WaitlistApiClient(
  `${process.env.NEXT_PUBLIC_WAITLIST_API_URL ?? ""}/home/api/waitlist`,
);

// 서버: DB(D1) 바인딩이 있으면 D1, 없으면 메모리 저장소 (로컬 개발은 wrangler 로컬 D1을 쓴다)
const memory = new InMemoryWaitlistRepository();

export type WaitlistServer = {
  service: RegisterWaitlistService;
  /** 요청 제한 통과 여부. 바인딩이 없으면(로컬) 항상 통과 */
  allow: (key: string) => Promise<boolean>;
  allowedOrigins: string[];
};

export async function createWaitlistServer(): Promise<WaitlistServer> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  return {
    service: new RegisterWaitlistService(env.DB ? new D1WaitlistRepository(env.DB) : memory),
    allow: async (key) => (env.WAITLIST_RATE_LIMITER ? (await env.WAITLIST_RATE_LIMITER.limit({ key: RateLimitKey.of(key) })).success : true),
    allowedOrigins: (env.WAITLIST_ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
  };
}

// 기록 체험판 (70-mvp-records §7). 브라우저 폼 검사 · 서버가 같은 시계를 쓴다
export const clock = new SystemClock();

type RecordsCommon = {
  get: GetRecordService;
  create: CreateRecordService;
  update: UpdateRecordService;
  remove: DeleteRecordService;
  home: GetHomeSummaryService;
  calendar: GetMonthCalendarService;
  report: GetMonthlyReportService;
  images: ImageStorage;
  limiter: WriteRateLimiter;
};

/**
 * trial: 공개 체험판(D1 · R2, 쪽 번호 목록, 사진 있음).
 * account: 로그인한 계정(백엔드, 달 단위 목록, 사진 없음, 카드는 서버 등록 카드에서 고른다) — 85-login 5-2
 */
export type RecordsServer =
  | (RecordsCommon & { mode: "trial"; list: ListRecordsService })
  | (RecordsCommon & { mode: "account"; months: ListMonthRecordsService; cards: () => Promise<ServerCard[]>; settle: SettleServer });

/** 하루 마무리 · SVX(로그인한 계정만, 85-login §11) */
export type SettleServer = { calendar: GetSettleCalendarService; day: SettleDayService; home: GetHomeSettleService; points: GetPointsService };

/** 로그인한 계정으로 열 때 넘긴다. [clientIp] 는 CF-Connecting-IP — 백엔드 요청 제한이 사용자 단위로 걸리게 */
export type RecordAccount = { accessToken: string; clientIp: string | null };

/** 로그인한 계정의 백엔드 연결(기록 · 카드). 백엔드 주소가 없는 배포면 멈춘다(로그인도 켜지지 않는다) */
function accountBackend(
  env: CloudflareEnv,
  account: RecordAccount,
): { store: BackendRecordStore; cards: BackendCardDirectory; settlements: BackendSettlementGateway; recurring: BackendRecurringItemRepository } {
  if (!env.API_BASE_URL) throw new Error("API_BASE_URL 이 없어요");
  const api = new BackendApiClient(env.API_BASE_URL, env.EDGE_PROXY_SECRET || null, account.clientIp);
  const cards = new BackendCardDirectory(api, account.accessToken);
  return {
    store: new BackendRecordStore(api, account.accessToken, cards),
    cards,
    settlements: new BackendSettlementGateway(api, account.accessToken),
    recurring: new BackendRecurringItemRepository(api, account.accessToken, cards),
  };
}

// 서버: 체험판은 바인딩이 없으면 멈춘다(메모리 저장소로 대신하지 않음 — 로컬도 wrangler 로컬 D1 · R2를 쓴다)
// 한 요청(화면 · 액션 하나)마다 새로 만든다 — 로그인한 계정은 받은 달 기록을 그 요청 안에서만 다시 쓴다
export async function createRecordsServer(account: RecordAccount | null = null): Promise<RecordsServer> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  if (account) {
    const { store, cards, settlements } = accountBackend(env, account);
    const stats = new ListStatsReader((from, to) => store.between(from, to));
    const images = new NoImageStorage();
    return {
      mode: "account",
      months: new ListMonthRecordsService(store, clock),
      cards: () => cards.active(),
      settle: {
        calendar: new GetSettleCalendarService(settlements, clock),
        day: new SettleDayService(settlements, clock),
        home: new GetHomeSettleService(settlements, clock),
        points: new GetPointsService(settlements),
      },
      ...recordServices(store, stats, images),
      // 백엔드가 사용자마다 요청 수를 제한한다(분당 30회 · 하루 100건)
      limiter: new WriteRateLimiter(),
    };
  }
  if (!env.RECORDS_DB || !env.RECORD_IMAGES) throw new Error("RECORDS_DB · RECORD_IMAGES 바인딩이 없어요");
  const repository = new D1RecordRepository(env.RECORDS_DB);
  const images = new R2ImageStorage(env.RECORD_IMAGES);
  return {
    mode: "trial",
    list: new ListRecordsService(repository),
    ...recordServices(repository, new D1RecordStatsReader(env.RECORDS_DB), images),
    limiter: new WriteRateLimiter(env.RECORDS_RATE_LIMITER),
  };
}

function recordServices(store: RecordStore, stats: RecordStatsReader, images: ImageStorage): Omit<RecordsCommon, "limiter"> {
  return {
    get: new GetRecordService(store),
    create: new CreateRecordService(store, images, clock),
    update: new UpdateRecordService(store, images, clock),
    remove: new DeleteRecordService(store, images),
    home: new GetHomeSummaryService(stats, clock),
    calendar: new GetMonthCalendarService(stats, clock),
    report: new GetMonthlyReportService(stats, clock),
    images,
  };
}

// 대화로 기록하기 (80-record-assistant). 문장 해석은 서버에서만 한다 — 키워드 사전 · OpenAI 키와 주소가 브라우저로 나가지 않는다
/** 하루 전체 OpenAI 호출 상한(Asia/Seoul 날짜, §7 제안값). 넘으면 그날은 규칙만으로 정리한다 */
const ASSISTANT_DAILY_LIMIT = 300;

export type AssistantServer = {
  interpret: InterpretSentenceService;
  save: SaveDraftsService;
  /** 패널을 열 때 읽는 것: 자주 적는 항목 · 채우지 않은 기록 · 고정지출 질문의 재료 */
  entry: GetAssistantEntryService;
  registerCard: RegisterCardService;
  recurring: { list: ListRecurringItemsService; register: RegisterRecurringItemService; update: UpdateRecurringItemService; remove: RemoveRecurringItemService };
  /** 「이번 달은 아니에요」를 서버에 남긴다(로그인한 계정 — 앱과 같은 값). 체험판은 null(브라우저가 기억한다, K14) */
  skipMonth: ((id: string, month: string) => Promise<boolean>) | null;
  /** 문장 보내기 제한(같은 IP 1분 20회, K17) */
  sendLimiter: WriteRateLimiter;
  /** 저장 · 카드 등록 · 고정지출 등록 · 수정 · 삭제는 기록 쓰기 제한을 함께 쓴다 — 저장 확인 한 번 = 요청 1회. 로그인한 계정은 백엔드가 제한한다 */
  limiter: WriteRateLimiter;
};

/** [account] 가 있으면 그 계정의 서버 기록 · 등록 카드로, 없으면 공개 체험판(D1)으로 연다 */
export async function createAssistantServer(account: RecordAccount | null = null): Promise<AssistantServer> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  if (!env.RECORDS_DB) throw new Error("RECORDS_DB 바인딩이 없어요");
  const ai = {
    // 키가 없으면(로컬에 .dev.vars가 없는 경우) 규칙만으로 정리한다
    organizer: env.OPENAI_API_KEY ? new OpenAiDraftOrganizer(env.OPENAI_API_KEY, env.OPENAI_MODEL) : null,
    limiter: new WriteRateLimiter(env.ASSISTANT_RATE_LIMITER),
    // 하루 전체 OpenAI 호출 상한은 체험판 · 로그인한 계정이 함께 쓴다
    usage: new D1AssistantUsage(env.RECORDS_DB),
    dailyLimit: ASSISTANT_DAILY_LIMIT,
    // 로그에는 실패 종류만 남긴다(문장 · 응답 금지, §5-4)
    onFailure: (failure: string) => console.error("[assistant] ORGANIZE_FAILED", failure),
    onUsage: (input: number, output: number) => console.log("[assistant] OPENAI_USAGE", input, output),
  };
  const sendLimiter = new WriteRateLimiter(env.ASSISTANT_SEND_RATE_LIMITER);
  if (account) {
    const { store, cards, recurring } = accountBackend(env, account);
    const stats = new ListStatsReader((from, to) => store.between(from, to));
    const ownedCards = new BackendCardRepository(cards);
    return {
      interpret: new InterpretSentenceService(clock, ai, ownedCards, recurring, new AnswerRecordQueryService(stats), stats),
      save: new SaveDraftsService(store, stats, clock),
      entry: new GetAssistantEntryService(stats, recurring, clock),
      registerCard: new RegisterCardService(ownedCards, clock),
      recurring: recurringServices(recurring),
      skipMonth: (id, month) => recurring.skipMonth(id, month),
      sendLimiter,
      // 백엔드가 사용자마다 요청 수를 제한한다
      limiter: new WriteRateLimiter(),
    };
  }
  const stats = new D1RecordStatsReader(env.RECORDS_DB);
  const cards = new D1CardRepository(env.RECORDS_DB);
  const recurring = new D1RecurringItemRepository(env.RECORDS_DB);
  return {
    interpret: new InterpretSentenceService(clock, ai, cards, recurring, new AnswerRecordQueryService(stats), stats),
    save: new SaveDraftsService(new D1RecordRepository(env.RECORDS_DB), stats, clock),
    entry: new GetAssistantEntryService(stats, recurring, clock),
    registerCard: new RegisterCardService(cards, clock),
    recurring: recurringServices(recurring),
    skipMonth: null,
    sendLimiter,
    limiter: new WriteRateLimiter(env.RECORDS_RATE_LIMITER),
  };
}

function recurringServices(repository: RecurringItemRepository): AssistantServer["recurring"] {
  return {
    list: new ListRecurringItemsService(repository),
    register: new RegisterRecurringItemService(repository, clock),
    update: new UpdateRecurringItemService(repository, clock),
    remove: new RemoveRecurringItemService(repository),
  };
}

// 로그인 (85-login). 브라우저는 백엔드를 직접 부르지 않는다 — 이 서버(Worker)가 토큰을 들고 대신 부른다(통합 가이드 3절)
// 쿠키 읽기 · 쓰기(next/headers)는 여기 두지 않는다 — 이 파일은 브라우저 코드도 가져다 쓴다. 쿠키는 src/app/app/_auth 가 맡는다

/** 웹 기기 정보의 app_version(x.y.z) — package.json 의 version 과 같게 둔다 */
const WEB_APP_VERSION = "0.1.0";

export type AuthServer = {
  /** 이 배포에서 쓸 수 있는 로그인 수단(키가 있는 것만) */
  providers: readonly AuthProvider[];
  sealer: CookieSealer;
  device: WebDeviceInfoFactory;
  start: StartLoginService;
  complete: CompleteLoginService;
  refresh: RefreshSessionService;
  logout: LogoutService;
  step: GetSignupStepService;
  account: GetAccountService;
  saveNickname: SaveNicknameService;
  saveConsents: SaveConsentsService;
  close: CloseAccountService;
};

/**
 * [origin] 은 이 요청의 사이트 주소(https://www.savelyglobal.com · http://localhost:3002) — 돌아오는 주소를 만든다.
 * 콘솔에 등록하지 않은 주소면 제공자가 거절하므로 Host 를 바꿔 보내도 다른 곳으로 새지 않는다.
 * [clientIp] 는 CF-Connecting-IP — 백엔드 요청 제한이 사용자 단위로 걸리게 넘긴다.
 * 세션 키 · 백엔드 주소가 없으면 null(로그인을 켜지 않은 배포).
 */
export async function createAuthServer(input: { origin: string; clientIp: string | null }): Promise<AuthServer | null> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  if (!env.SESSION_SECRET || !env.API_BASE_URL) return null;
  const gateway = new BackendAccountGateway(new BackendApiClient(env.API_BASE_URL, env.EDGE_PROXY_SECRET || null, input.clientIp));
  const providers = oauthClients(env, input.origin);
  return {
    providers: providers.map((p) => p.provider),
    sealer: new AesGcmCookieSealer(env.SESSION_SECRET),
    device: new WebDeviceInfoFactory(WEB_APP_VERSION),
    start: new StartLoginService(providers, new WebCryptoRandom(), clock),
    complete: new CompleteLoginService(providers, gateway, clock),
    refresh: new RefreshSessionService(gateway, clock),
    logout: new LogoutService(gateway),
    step: new GetSignupStepService(gateway),
    account: new GetAccountService(gateway),
    saveNickname: new SaveNicknameService(gateway),
    saveConsents: new SaveConsentsService(gateway),
    close: new CloseAccountService(gateway),
  };
}

/** 키(비밀 값)가 있는 제공자만 켠다 — 빠진 제공자는 로그인 화면에 버튼이 나오지 않는다 */
function oauthClients(env: CloudflareEnv, origin: string): OAuthProviderClient[] {
  const callback = (provider: AuthProvider) => `${origin}/app/auth/${provider}/callback`;
  const clients: OAuthProviderClient[] = [];
  if (env.KAKAO_REST_API_KEY && env.KAKAO_CLIENT_SECRET) clients.push(new KakaoOAuthClient(env.KAKAO_REST_API_KEY, env.KAKAO_CLIENT_SECRET, callback("kakao")));
  if (env.GOOGLE_WEB_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) clients.push(new GoogleOAuthClient(env.GOOGLE_WEB_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, callback("google")));
  if (env.APPLE_SERVICES_ID) clients.push(new AppleOAuthClient(env.APPLE_SERVICES_ID, callback("apple")));
  return clients;
}
