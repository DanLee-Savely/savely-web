// 로그인 · 가입 단계 · 계정 화면 문구 (docs/spec/85-login.md §6). 로그인 후 화면이라 포인트는 SVX 로 쓴다(00-decisions · 2026-11-27)
// 동의 항목 이름 · 설명은 앱(lib/data/models/consent.dart)과 같은 문장이다 — 바꾸면 앱도 함께 바꾼다
import type { AuthProvider } from "@/domain/auth/AuthProvider";
import type { ConsentCode } from "@/domain/auth/ConsentItem";

export const authContent = {
  meta: { login: "로그인", nickname: "닉네임 정하기", consent: "약관 동의", account: "내 계정" },
  login: {
    title: "세이블리에 로그인",
    desc: "앱과 같은 계정이에요. 앱에서 적은 기록을 웹에서도 이어서 볼 수 있어요.",
    providers: { kakao: "카카오로 계속하기", google: "Google로 계속하기", apple: "Apple로 계속하기" } satisfies Record<AuthProvider, string>,
    unavailable: "지금은 로그인을 쓸 수 없어요. 잠시 후 다시 시도해 주세요.",
    trialNote: "로그인하지 않아도 공개 체험판은 그대로 쓸 수 있어요. 체험판에 적은 기록은 계정으로 옮겨지지 않아요.",
    trialLink: "체험판으로 돌아가기",
  },
  /** ?error= 코드별 안내. 모르는 코드는 unknown */
  errors: {
    cancelled: "로그인을 취소했어요.",
    login_state_mismatch: "로그인을 처음부터 다시 시작해 주세요.",
    login_expired: "로그인 시간이 지났어요. 다시 시도해 주세요.",
    provider_login_failed: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.",
    session_ended: "로그인이 만료되었어요. 다시 로그인해 주세요.",
    rejoin_blocked: "탈퇴한 뒤 30일이 지나야 같은 계정으로 다시 가입할 수 있어요.",
    account_revoked: "이용이 정지된 계정이에요.",
    rate_limited: "요청이 많아요. 잠시 후 다시 시도해 주세요.",
    unavailable: "지금은 로그인을 쓸 수 없어요. 잠시 후 다시 시도해 주세요.",
    unknown: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.",
  } as Record<string, string>,
  /** ?notice= 안내(탈퇴 뒤) */
  notices: {
    closed: "계정을 삭제했어요. 30일이 지나면 같은 계정으로 다시 가입할 수 있어요.",
    closed_apple:
      "계정을 삭제했어요. Apple 로그인 연결은 Apple 계정 설정(appleid.apple.com > 로그인 및 보안 > Apple로 로그인)에서 세이블리를 직접 지워 주세요.",
  } as Record<string, string>,
  nickname: {
    title: "어떻게 불러 드릴까요?",
    desc: "홈과 리포트에서 이 이름으로 불러 드려요. 나중에 앱에서 바꿀 수 있어요.",
    label: "닉네임",
    placeholder: "예: 단단",
    submit: "다음",
    empty: "닉네임을 적어 주세요.",
    tooLong: "20자까지 쓸 수 있어요.",
  },
  consent: {
    title: "약관에 동의해 주세요",
    desc: "필수 항목에 동의해야 세이블리를 쓸 수 있어요. 선택 항목은 언제든 바꿀 수 있어요.",
    requiredHeading: "필수",
    optionalHeading: "선택",
    all: "필수 항목에 모두 동의",
    submit: "동의하고 시작하기",
    missing: "필수 항목에 모두 동의해 주세요.",
    items: {
      TERMS_OF_SERVICE: { label: "이용약관", desc: "서비스 이용 조건과 회원의 권리·의무" },
      PRIVACY_POLICY: { label: "개인정보 수집·이용 동의", desc: "기록·계정 정보를 어떻게 쓰고 얼마나 보관하는지" },
      AGE_14_OVER: { label: "만 14세 이상입니다", desc: "만 14세 미만은 보호자 계정으로만 가입할 수 있어요" },
      MARKETING: { label: "마케팅 정보 수신", desc: "이벤트·혜택 안내를 알림이나 메일로 받아요" },
      RESEARCH: { label: "연구·설문 참여", desc: "설문 요청을 받고, 참여 여부는 그때 정할 수 있어요" },
      DATA_ANALYTICS: { label: "데이터 분석 활용", desc: "기록을 통계로 묶어 서비스 개선에 씁니다(개인 식별 정보 제외)" },
    } satisfies Record<ConsentCode, { label: string; desc: string }>,
  },
  account: {
    title: "내 계정",
    nickname: "닉네임",
    connected: "연결된 로그인",
    providerNames: { kakao: "카카오", google: "Google", apple: "Apple" } as Record<string, string>,
    logout: "로그아웃",
    closeHeading: "계정 삭제",
    closeDesc: "계정을 삭제하면 앱과 웹의 기록 · SVX 내역을 다시 볼 수 없어요. 30일이 지나면 같은 계정으로 새로 가입할 수 있어요.",
    closeConfirm: "기록과 SVX 내역이 모두 사라진다는 것을 확인했어요",
    close: "계정 삭제",
    closeMissing: "확인란에 체크해 주세요.",
  },
  sidebar: { login: "로그인", account: "내 계정", logout: "로그아웃" },
  common: { retry: "잠시 후 다시 시도해 주세요.", failed: "처리하지 못했어요. 잠시 후 다시 시도해 주세요." },
} as const;

export function authErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return authContent.errors[code] ?? authContent.errors.unknown;
}
