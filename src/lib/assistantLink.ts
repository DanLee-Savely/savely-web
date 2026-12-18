// 「대화로 기록하기」 패널을 연 채로 들어오는 주소(80-record-assistant E5).
// `/app?chat=1` → 홈 + 패널 열림. 소개 사이트의 「웹에서 체험하기」와 S05b 버튼이 이 주소로 온다.
// 패널을 연 뒤에는 주소에서 chat을 지운다 — 새로고침 · 뒤로 가기로 다시 열리지 않게
export const ASSISTANT_CHAT_PARAM = "chat";
export const ASSISTANT_CHAT_HREF = `/app?${ASSISTANT_CHAT_PARAM}=1`;

/**
 * 패널을 연 뒤 남길 주소. chat만 지우고 나머지 쿼리는 그대로 둔다 —
 * 방문 통계 스크립트는 화면이 뜬 뒤에 불러와져 그때 주소의 `utm_*`을 읽는다(90-measurement-search §2-4).
 * search는 앞의 `?`가 있어도 없어도 된다
 */
export function hrefWithoutChatParam(pathname: string, search: string): string {
  const rest = new URLSearchParams(search);
  rest.delete(ASSISTANT_CHAT_PARAM);
  const query = rest.toString();
  return query ? `${pathname}?${query}` : pathname;
}
