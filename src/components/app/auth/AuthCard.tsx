import type { ReactNode } from "react";

// 로그인 · 가입 단계 화면 틀: 가운데 카드 하나 — 제목 · 설명 · 내용
export function AuthCard({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="mx-auto mt-10 flex w-full max-w-[440px] flex-col gap-6 rounded-sv-lg border border-sv-border-2 bg-sv-surface p-7 lg:mt-16">
      <div className="flex flex-col gap-2">
        <h1 className="sv-text-title-section-20 text-sv-text">{title}</h1>
        {desc && <p className="sv-text-body-15 break-keep text-sv-text-2">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

/** 폼 아래 한 줄 오류 · 안내 */
export function AuthMessage({ text, tone = "danger" }: { text: string | null; tone?: "danger" | "info" }) {
  if (!text) return null;
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={`sv-text-support-13 break-keep ${tone === "danger" ? "text-sv-danger" : "text-sv-text-2"}`}>
      {text}
    </p>
  );
}
