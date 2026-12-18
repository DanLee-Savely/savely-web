import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { homeContent } from "@/content/home.content";
import { GuideArticle } from "@/domain/guide/GuideArticle";
import { FORBIDDEN_WORDS } from "@/lib/copyRules";
import { GUIDE_LIST_PATH, guidePath, sitemapEntries } from "@/lib/guideSeo";
import { guideImages } from "./images";
import { guideCatalog, guideSources } from "./index";

// 실제 원고(src/content/guide/*.md) 점검 (91-content §3 · §4). 파일은 테스트에서만 읽는다 — 사이트는 빌드할 때 묶인 글자를 쓴다
const dir = fileURLToPath(new URL(".", import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort();

describe("가이드 원고", () => {
  it("폴더의 원고가 빠짐없이 등록돼 있고, 등록한 글자가 파일과 같다", () => {
    expect(Object.keys(guideSources).sort().map((slug) => `${slug}.md`)).toEqual(files);
    for (const file of files) expect(guideSources[file.replace(/\.md$/, "")], file).toBe(readFileSync(`${dir}${file}`, "utf8"));
  });

  it("모든 원고가 형식에 맞고, 파일 이름과 slug가 같다", () => {
    for (const [slug, source] of Object.entries(guideSources)) expect(GuideArticle.parse(source).slug).toBe(slug);
  });

  it("금지 표현이 없다(문구 규칙)", () => {
    for (const [slug, source] of Object.entries(guideSources)) expect(source.match(FORBIDDEN_WORDS)?.[0], slug).toBeUndefined();
  });

  it("게시한 글이 있으면 가이드 문구(안내 상자 · 링크 이름)가 승인된 상태여야 한다", () => {
    if (guideCatalog.published.length) expect(homeContent.guide.approved).toBe(true);
  });

  // 대표 승인 2026-12-18 (91-content §4-B): 1차 5편 + 2차 11편. 글을 더 게시하면 이 목록에 slug를 더한다
  const PUBLISHED = [
    "gagyebu-habit", "sugi-vs-jadong-gagyebu", "ai-gagyebu", "apptech-gagyebu", "gagyebu-app-goreugi",
    "sobi-seupgwan", "gojeong-jichul", "handal-jichul", "yeonmal-jichul", "honja-saenghwalbi", "chungdong-gumae",
    "tongjang-jjogaegi", "yeonmaljeongsan-card", "keopigap", "mujichul-challenge", "sikbi",
  ];

  it("게시한 16편이 목록 · 사이트맵 · 글 주소에 나온다", () => {
    expect(guideCatalog.published.map((a) => a.slug).sort()).toEqual([...PUBLISHED].sort());
    for (const slug of PUBLISHED) expect(guideCatalog.find(slug), slug).toMatchObject({ slug, status: "published" });
    const paths = sitemapEntries(guideCatalog).map((e) => e.path);
    expect(paths).toContain(GUIDE_LIST_PATH);
    for (const slug of PUBLISHED) expect(paths, slug).toContain(guidePath(slug));
  });

  it("주소(slug)는 게시한 뒤 바꾸지 않는다 — 검색엔진에 등록한 주소다(대표 2026-12-18)", () => {
    expect(PUBLISHED.map(guidePath)).toEqual([
      "/home/guide/gagyebu-habit",
      "/home/guide/sugi-vs-jadong-gagyebu",
      "/home/guide/ai-gagyebu",
      "/home/guide/apptech-gagyebu",
      "/home/guide/gagyebu-app-goreugi",
      "/home/guide/sobi-seupgwan",
      "/home/guide/gojeong-jichul",
      "/home/guide/handal-jichul",
      "/home/guide/yeonmal-jichul",
      "/home/guide/honja-saenghwalbi",
      "/home/guide/chungdong-gumae",
      "/home/guide/tongjang-jjogaegi",
      "/home/guide/yeonmaljeongsan-card",
      "/home/guide/keopigap",
      "/home/guide/mujichul-challenge",
      "/home/guide/sikbi",
    ]);
    for (const slug of PUBLISHED) expect(files, slug).toContain(`${slug}.md`);
  });

  it("원고가 가리키는 그림 · 그림 폴더의 파일 · 등록부가 빠짐없이 맞는다(안 쓰는 그림도 없다)", () => {
    for (const [slug, source] of Object.entries(guideSources)) {
      const used = GuideArticle.parse(source).imageFiles.sort();
      const folder = `${dir}images/${slug}`;
      expect(existsSync(folder) ? readdirSync(folder).sort() : [], `${slug} 폴더`).toEqual(used);
      expect(Object.keys(guideImages[slug] ?? {}).sort(), `${slug} 등록부`).toEqual(used);
    }
    expect(Object.keys(guideImages).filter((slug) => !(slug in guideSources)), "원고 없는 등록").toEqual([]);
    expect(readdirSync(`${dir}images`).filter((slug) => !(slug in guideSources)), "원고 없는 폴더").toEqual([]);
  });

  it("게시한 16편은 모두 표지가 있다 — 글 맨 위 · 공유 미리보기 · 구조화 데이터에 쓴다", () => {
    for (const slug of PUBLISHED) expect(guideCatalog.find(slug)?.cover, slug).toBe("00-cover.png");
  });

  it("그림 설명에 옛 용어(정산 · 마감)를 쓰지 않는다(대표 2026-12-01 · 12-18)", () => {
    for (const article of guideCatalog.published) {
      for (const block of article.blocks) if (block.type === "image") expect(block.alt, `${article.slug}/${block.file}`).not.toMatch(/정산|마감/);
    }
  });

  it("게시한 글의 날짜는 YYYY-MM-DD이고, 사이트맵의 고친 날짜와 같다", () => {
    const entries = sitemapEntries(guideCatalog);
    for (const article of guideCatalog.published) {
      expect(article.publishedAt, article.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entries.find((e) => e.path === guidePath(article.slug))?.lastModified, article.slug).toBe(article.updatedAt);
    }
  });
});
