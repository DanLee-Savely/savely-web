import { describe, expect, it } from "vitest";
import { ASSISTANT_CHAT_HREF, hrefWithoutChatParam } from "./assistantLink";

// 패널을 연 뒤 남는 주소 (80-record-assistant E5 · 90-measurement-search §2-4)
describe("패널을 연 채로 들어오는 주소에서 chat 지우기", () => {
  it("chat만 있으면 쿼리 없는 주소가 남는다", () => {
    expect(hrefWithoutChatParam("/app", "chat=1")).toBe("/app");
    expect(hrefWithoutChatParam("/app", new URL(ASSISTANT_CHAT_HREF, "https://www.savelyglobal.com").search)).toBe("/app");
  });

  it("/app?chat=1&utm_source=naver_blog 로 들어오면 /app?utm_source=naver_blog 가 남는다", () => {
    expect(hrefWithoutChatParam("/app", "chat=1&utm_source=naver_blog")).toBe("/app?utm_source=naver_blog");
    expect(hrefWithoutChatParam("/app", "?chat=1&utm_source=naver_blog")).toBe("/app?utm_source=naver_blog");
  });

  it("chat이 어디에 있든 나머지 쿼리는 순서와 값 그대로 남는다", () => {
    expect(
      hrefWithoutChatParam("/app", "utm_source=naver_blog&utm_medium=blog&chat=1&utm_campaign=launch_waitlist&utm_content=2026-12-02_ai_gagyebu"),
    ).toBe("/app?utm_source=naver_blog&utm_medium=blog&utm_campaign=launch_waitlist&utm_content=2026-12-02_ai_gagyebu");
  });

  it("utm이 아닌 쿼리도 지우지 않는다 — 본인 방문 표시 · 디버그 표시도 통계 쪽이 주소에서 읽는다", () => {
    expect(hrefWithoutChatParam("/app", "sv_internal=1&chat=1")).toBe("/app?sv_internal=1");
    expect(hrefWithoutChatParam("/app", "chat=1&gclid=abc123")).toBe("/app?gclid=abc123");
  });

  it("쿼리가 없으면 경로만 돌려준다", () => {
    expect(hrefWithoutChatParam("/app", "")).toBe("/app");
  });
});
