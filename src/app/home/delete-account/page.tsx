import type { Metadata } from "next";
import Link from "next/link";
import { SiteTopBar } from "@/components/common/SiteTopBar";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { homeContent } from "@/content/home.content";

const { deleteAccount } = homeContent;

export const metadata: Metadata = {
  title: deleteAccount.meta.title,
  description: deleteAccount.meta.description,
  alternates: { canonical: "/home/delete-account" },
};

// /home/delete-account — Google Play에 내는 「계정 삭제 요청」 주소(00-decisions PV-2).
// 앱을 설치하지 않아도 열려야 하고, 남는 정보 · 기간은 개인정보처리방침 3번과 같아야 한다.
export default function DeleteAccountPage() {
  return (
    <>
      <SiteTopBar />
      <main className="flex-1 bg-sv-bg px-5 py-14 lg:py-24">
        <article className="mx-auto flex max-w-180 flex-col gap-10">
          <div className="flex flex-col items-start gap-3">
            <h1 className="sv-text-hero-34 text-sv-text">{deleteAccount.title}</h1>
            <p className="sv-text-body-15 text-sv-text-2">{deleteAccount.intro}</p>
          </div>
          {deleteAccount.sections.map((s) => (
            <section key={s.title} className="flex flex-col gap-3">
              <h2 className="sv-text-title-section-20 text-sv-text">{s.title}</h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 sv-text-body-15 text-sv-text-2">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="sv-text-support-13 text-sv-text-3">
            {deleteAccount.more.text}{" "}
            <Link href={deleteAccount.more.link.href} className="text-sv-accent underline underline-offset-2 hover:text-sv-accent-deep">
              {deleteAccount.more.link.label}
            </Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
