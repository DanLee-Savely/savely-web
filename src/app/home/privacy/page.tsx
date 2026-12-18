import type { Metadata } from "next";
import { SiteTopBar } from "@/components/common/SiteTopBar";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { homeContent } from "@/content/home.content";

const { privacy } = homeContent;

export const metadata: Metadata = {
  title: privacy.meta.title,
  alternates: { canonical: "/home/privacy" },
};

// /home/privacy — 출시 알림 신청과 기록 체험판(대화로 기록하기의 OpenAI 전송 포함)의 실제 처리 방식과 일치해야 한다
// (30-waitlist §6, 80-record-assistant §8). 「초안」 표시는 2026-12-18 대표 결정으로 뗐다 (00-decisions C6)
export default function PrivacyPage() {
  return (
    <>
      <SiteTopBar />
      <main className="flex-1 bg-sv-bg px-5 py-14 lg:py-24">
        <article className="mx-auto flex max-w-180 flex-col gap-10">
          <div className="flex flex-col items-start gap-3">
            <h1 className="sv-text-hero-34 text-sv-text">{privacy.title}</h1>
            <p className="sv-text-body-15 text-sv-text-2">{privacy.intro}</p>
          </div>
          {privacy.sections.map((s) => (
            <section key={s.title} className="flex flex-col gap-3">
              <h2 className="sv-text-title-section-20 text-sv-text">{s.title}</h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 sv-text-body-15 text-sv-text-2">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="sv-text-support-13 text-sv-text-3">{privacy.effective}</p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
