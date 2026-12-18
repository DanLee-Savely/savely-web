import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeFunnelProvider } from "@/components/analytics/HomeFunnelProvider";
import { SiteTopBar } from "@/components/common/SiteTopBar";
import { GuideBody, guideImageClass, guideImageSizes } from "@/components/guide/GuideBody";
import { GuideEndBox } from "@/components/guide/GuideEndBox";
import { WaitlistDialogProvider } from "@/components/interactive/WaitlistDialogProvider";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { guideCatalog } from "@/content/guide";
import { guideImages } from "@/content/guide/images";
import type { GuideArticle } from "@/domain/guide/GuideArticle";
import { homeContent } from "@/content/home.content";
import { articleJsonLd, formatGuideDate, GUIDE_LIST_PATH, guidePath, jsonLdText } from "@/lib/guideSeo";

const { guide, footer } = homeContent;
const origin = `https://${footer.site}`;

/** 글의 표지 그림(머리말 cover). 없으면 null. 원고가 가리키는 그림이 등록돼 있지 않으면 빌드가 멈춘다 */
function coverOf(article: GuideArticle): StaticImageData | null {
  if (!article.cover) return null;
  const image = guideImages[article.slug]?.[article.cover];
  if (!image) throw new Error(`가이드 표지가 등록돼 있지 않다: ${article.slug}/${article.cover}`);
  return image;
}

// 게시한 글만 빌드할 때 정적으로 만든다. 여기에 없는 주소(초안 · 없는 글)는 그리지 않고 404로 답한다 (91-content §4-2 · §4-3)
export const dynamicParams = false;
export function generateStaticParams(): { slug: string }[] {
  return guideCatalog.published.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/home/guide/[slug]">): Promise<Metadata> {
  const article = guideCatalog.find((await params).slug);
  if (!article) return { robots: { index: false, follow: false } };
  const path = guidePath(article.slug);
  const cover = coverOf(article);
  return {
    title: `${article.title} | ${footer.company}`,
    description: article.description,
    alternates: { canonical: path },
    openGraph: {
      title: article.title,
      description: article.description,
      url: path,
      siteName: footer.company,
      locale: "ko_KR",
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      // 공유 미리보기 그림: 표지. 없으면 그림 없이 나간다
      ...(cover ? { images: [{ url: cover.src, width: cover.width, height: cover.height, alt: article.title }] } : {}),
    },
  };
}

// /home/guide/<slug> — 가이드 글 (91-content §4-4): 제목 · 날짜 · 표지 · 본문(그림 포함) · 글 끝 안내 상자. 모바일도 지원한다
export default async function GuideArticlePage({ params }: PageProps<"/home/guide/[slug]">) {
  const article = guideCatalog.find((await params).slug);
  if (!article) notFound();
  const cover = coverOf(article);
  const jsonLd = articleJsonLd(article, { origin, name: footer.company, logo: `${origin}/home/icon.png` }, cover?.src ?? null);
  return (
    <HomeFunnelProvider guideSlug={article.slug}>
      <WaitlistDialogProvider>
        <SiteTopBar />
        <main className="flex-1 bg-sv-bg px-5 py-10 lg:py-20">
          <article className="mx-auto flex max-w-180 flex-col gap-8">
            <header className="flex flex-col items-start gap-3 break-keep">
              <Link href={GUIDE_LIST_PATH} className="inline-flex items-center gap-1 sv-text-support-13 text-sv-text-2 hover:text-sv-text">
                <ChevronLeft aria-hidden className="size-4" />
                {guide.backToList}
              </Link>
              <h1 className="sv-text-hero-34 text-sv-text">{article.title}</h1>
              <p className="sv-text-support-13 text-sv-text-3">
                <time dateTime={article.publishedAt}>{formatGuideDate(article.publishedAt)}</time>
                {article.revised && (
                  <>
                    {" · "}
                    <time dateTime={article.updatedAt}>{formatGuideDate(article.updatedAt)}</time> {guide.revised}
                  </>
                )}
              </p>
            </header>
            {/* 표지: 글 맨 위. 첫 화면에 보이는 그림이라 먼저 불러온다. 대체 글은 글 제목 */}
            {cover && <Image src={cover} alt={article.title} preload sizes={guideImageSizes(cover)} className={`mx-auto ${guideImageClass(cover)}`} />}
            <GuideBody blocks={article.blocks} images={guideImages[article.slug] ?? {}} />
            {/* 안내 상자 문구는 대표 승인 뒤에 보인다(home.content.ts의 guide.approved) */}
            {guide.approved && <GuideEndBox />}
          </article>
        </main>
        <SiteFooter />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
      </WaitlistDialogProvider>
    </HomeFunnelProvider>
  );
}
