import { GuideFormatError } from "./errors";

// 가이드 글 본문(마크다운의 일부)을 블록으로 읽는다 (91-content §4-3).
// 지원: 소제목(## · ###) · 문단 · 목록(- · 1.) · 굵게(**) · 링크([글](주소)) · 그림(![설명](파일.png), 한 줄에 하나).
// 그 밖의 문법은 읽지 않고 오류로 알린다 —
// 모르는 문법이 기호째 화면에 나가는 것보다 빌드 · 테스트에서 멈추는 편이 낫다.
// 결과는 HTML 문자열이 아니라 블록 값이다. 화면은 이 값을 요소로 그대로 그린다(문자열을 끼워 넣지 않는다)

export type GuideInline =
  | { type: "text"; text: string }
  | { type: "strong"; text: string }
  | { type: "link"; text: string; href: string };

export type GuideBlock =
  | { type: "heading"; level: 2 | 3; inlines: GuideInline[] }
  | { type: "paragraph"; inlines: GuideInline[] }
  | { type: "list"; ordered: boolean; items: GuideInline[][] }
  /** 그림 한 장. file은 그 글의 그림 폴더 안 파일 이름, alt는 그림 아래에 보이는 설명이자 대체 글 */
  | { type: "image"; file: string; alt: string };

const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^-\s+(.+)$/;
const NUMBERED = /^\d+\.\s+(.+)$/;
/** 그림 줄. 설명은 비울 수 없고, 주소 자리에는 파일 이름만 온다 */
const IMAGE = /^!\[([^\]]*)\]\(([^)]*)\)$/;
/** 그림 파일 이름: 소문자 · 숫자 · 붙임표 + .png. 경로 · 바깥 주소는 받지 않는다 — 그림은 저장소에 든 것만 쓴다 */
export const GUIDE_IMAGE_FILE = /^[a-z0-9]+(-[a-z0-9]+)*\.png$/;
/** 지원하지 않는 블록의 첫머리: 큰 제목(#) · 더 작은 제목(####) · 인용 · 코드 · 표 · HTML · 가로줄 · 별표 목록 */
const UNSUPPORTED = /^(#(\s|$)|#{4,}|>|```|~~~|\||<|---+$|\*\s)/;
const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
/** 읽고 남은 글자에 문법 기호가 남아 있으면 짝이 맞지 않은 것이다 */
const LEFTOVER = /\*\*|\]\(|`/;
/** 사이트 안 주소(/로 시작하거나 우리 도메인) */
const INTERNAL = /^(\/|https:\/\/(www\.)?savelyglobal\.com)/;

export class GuideMarkdown {
  static parse(body: string): GuideBlock[] {
    const blocks: GuideBlock[] = [];
    let paragraph: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", inlines: GuideMarkdown.inline(paragraph.join(" ")) });
      paragraph = [];
    };

    for (const raw of body.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) {
        flush();
        continue;
      }
      if (UNSUPPORTED.test(line)) throw new GuideFormatError("UNSUPPORTED_SYNTAX");
      const heading = HEADING.exec(line);
      const item = BULLET.exec(line) ?? NUMBERED.exec(line);
      if (line.startsWith("![")) {
        flush();
        blocks.push(GuideMarkdown.image(line));
      } else if (heading) {
        flush();
        blocks.push({ type: "heading", level: heading[1].length as 2 | 3, inlines: GuideMarkdown.inline(heading[2]) });
      } else if (item) {
        flush();
        GuideMarkdown.addItem(blocks, NUMBERED.test(line), GuideMarkdown.inline(item[1]));
      } else {
        paragraph.push(line);
      }
    }
    flush();
    return blocks;
  }

  /** 그림 줄 `![설명](파일.png)`. 설명이 비었거나 파일 이름이 규칙에 맞지 않으면 멈춘다 */
  private static image(line: string): GuideBlock {
    const m = IMAGE.exec(line);
    const alt = m?.[1].trim() ?? "";
    if (!m || !alt || !GUIDE_IMAGE_FILE.test(m[2])) throw new GuideFormatError("INVALID_IMAGE");
    return { type: "image", file: m[2], alt };
  }

  /** 바로 앞 블록이 같은 종류의 목록이면 거기에 잇고, 아니면 새 목록을 연다 */
  private static addItem(blocks: GuideBlock[], ordered: boolean, item: GuideInline[]): void {
    const last = blocks.at(-1);
    if (last?.type === "list" && last.ordered === ordered) last.items.push(item);
    else blocks.push({ type: "list", ordered, items: [item] });
  }

  private static inline(text: string): GuideInline[] {
    // 그림은 줄 하나를 통째로 써야 한다 — 문장 · 목록 · 소제목 안의 그림은 받지 않는다
    if (text.includes("![")) throw new GuideFormatError("INVALID_IMAGE");
    const out: GuideInline[] = [];
    let at = 0;
    for (const m of text.matchAll(INLINE)) {
      if (m.index > at) out.push(GuideMarkdown.plain(text.slice(at, m.index)));
      out.push(m[1] !== undefined ? { type: "strong", text: m[1] } : { type: "link", text: m[2], href: GuideMarkdown.href(m[3]) });
      at = m.index + m[0].length;
    }
    if (at < text.length) out.push(GuideMarkdown.plain(text.slice(at)));
    return out;
  }

  private static plain(text: string): GuideInline {
    if (LEFTOVER.test(text)) throw new GuideFormatError("UNSUPPORTED_SYNTAX");
    return { type: "text", text };
  }

  /** 링크 주소: 사이트 안 경로(/…) 또는 https 주소만. 사이트 안 링크에는 UTM을 붙이지 않는다(방문 경로가 덮여 측정이 틀어진다, 91 §4-10) */
  private static href(href: string): string {
    if (!/^(\/[^/]|https:\/\/)/.test(href) && href !== "/") throw new GuideFormatError("INVALID_LINK");
    if (INTERNAL.test(href) && /[?&]utm_/.test(href)) throw new GuideFormatError("UTM_ON_INTERNAL_LINK");
    return href;
  }
}
