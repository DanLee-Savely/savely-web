import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { GuideBlock, GuideInline } from "@/domain/guide/GuideMarkdown";
import { cn } from "@/lib/utils";

// 가이드 글 본문 — GuideMarkdown이 읽은 블록을 요소로 그린다(HTML 문자열을 끼워 넣지 않는다).
// 글자 스타일은 소개 사이트 그대로: 소제목 Title/Section 20 · 본문 Body/15

function Inlines({ inlines }: { inlines: GuideInline[] }) {
  return inlines.map((inline, i) => {
    if (inline.type === "strong") return <strong key={i} className="font-semibold text-sv-text">{inline.text}</strong>;
    if (inline.type === "text") return inline.text;
    const className = "text-sv-accent underline underline-offset-2 hover:text-sv-accent-deep";
    // 사이트 안 주소는 화면 안에서 이동하고, 밖의 주소는 새 창으로 연다
    return inline.href.startsWith("/") ? (
      <Link key={i} href={inline.href} className={className}>{inline.text}</Link>
    ) : (
      <a key={i} href={inline.href} target="_blank" rel="noopener noreferrer" className={className}>{inline.text}</a>
    );
  });
}

/** 세로로 길거나 정사각형에 가까운 그림(카드 · 표지 · 앱 화면)인가 — PC에서 너무 커지지 않게 폭을 줄인다. 가로로 넓은 화면 캡처는 본문 폭을 다 쓴다 */
const isTall = (image: StaticImageData): boolean => image.height >= image.width * 0.8;
/** 그림이 화면에서 차지하는 폭: 본문 폭 720, 세로로 긴 그림은 480, 모바일은 화면 폭 */
export const guideImageSizes = (image: StaticImageData): string => (isTall(image) ? "(min-width: 520px) 480px, 100vw" : "(min-width: 760px) 720px, 100vw");
export const guideImageClass = (image: StaticImageData): string => cn("h-auto w-full rounded-sv-lg border border-sv-border-2", isTall(image) && "max-w-120");

// 그림 한 장 + 아래 설명 (91-content §3-8). 설명은 그림의 대체 글과 같은 글이라, 화면 낭독기가 두 번 읽지 않게 아래 글은 감춘다.
// 표지 밖의 그림은 화면 가까이 왔을 때 불러온다(next/image 기본)
function Figure({ image, alt }: { image: StaticImageData; alt: string }) {
  return (
    <figure className="my-2 flex flex-col items-center gap-2">
      <Image src={image} alt={alt} sizes={guideImageSizes(image)} className={guideImageClass(image)} />
      <figcaption aria-hidden className="text-center sv-text-support-13 break-keep text-sv-text-3">{alt}</figcaption>
    </figure>
  );
}

/** [images]: 이 글의 그림(파일 이름 → 그림). 원고가 가리키는 그림이 없으면 빌드가 멈춘다 */
export function GuideBody({ blocks, images }: { blocks: GuideBlock[]; images: Record<string, StaticImageData> }) {
  return (
    <div className="flex flex-col gap-4 sv-text-body-15 break-keep text-sv-text-2">
      {blocks.map((block, i) => {
        if (block.type === "heading") {
          const Tag = block.level === 2 ? "h2" : "h3";
          return (
            <Tag key={i} className={block.level === 2 ? "mt-6 sv-text-title-section-20 text-sv-text" : "mt-2 sv-text-label-15 text-sv-text"}>
              <Inlines inlines={block.inlines} />
            </Tag>
          );
        }
        if (block.type === "paragraph") {
          return (
            <p key={i}>
              <Inlines inlines={block.inlines} />
            </p>
          );
        }
        if (block.type === "image") {
          const image = images[block.file];
          if (!image) throw new Error(`가이드 그림이 등록돼 있지 않다: ${block.file}`);
          return <Figure key={i} image={image} alt={block.alt} />;
        }
        const Tag = block.ordered ? "ol" : "ul";
        return (
          <Tag key={i} className={`flex flex-col gap-1.5 pl-5 ${block.ordered ? "list-decimal" : "list-disc"}`}>
            {block.items.map((item, k) => (
              <li key={k}>
                <Inlines inlines={item} />
              </li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
