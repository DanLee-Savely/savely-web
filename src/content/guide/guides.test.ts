import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { homeContent } from "@/content/home.content";
import { GuideArticle } from "@/domain/guide/GuideArticle";
import { FORBIDDEN_WORDS } from "@/lib/copyRules";
import { GUIDE_LIST_PATH, guidePath, sitemapEntries } from "@/lib/guideSeo";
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

  // 대표 승인 2026-12-18 (91-content §4-B). 글을 더 게시하면 이 목록에 slug를 더한다
  const PUBLISHED = ["gagyebu-habit", "sugi-vs-jadong-gagyebu", "ai-gagyebu", "apptech-gagyebu", "gagyebu-app-goreugi"];

  it("게시한 5편이 목록 · 사이트맵 · 글 주소에 나온다", () => {
    expect(guideCatalog.published.map((a) => a.slug).sort()).toEqual([...PUBLISHED].sort());
    for (const slug of PUBLISHED) expect(guideCatalog.find(slug), slug).toMatchObject({ slug, status: "published" });
    const paths = sitemapEntries(guideCatalog).map((e) => e.path);
    expect(paths).toContain(GUIDE_LIST_PATH);
    for (const slug of PUBLISHED) expect(paths, slug).toContain(guidePath(slug));
  });

  it("게시한 글의 날짜는 YYYY-MM-DD이고, 사이트맵의 고친 날짜와 같다", () => {
    const entries = sitemapEntries(guideCatalog);
    for (const article of guideCatalog.published) {
      expect(article.publishedAt, article.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entries.find((e) => e.path === guidePath(article.slug))?.lastModified, article.slug).toBe(article.updatedAt);
    }
  });
});
