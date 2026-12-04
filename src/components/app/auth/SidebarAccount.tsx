import Link from "next/link";
import { authContent } from "@/content/auth.content";

const { sidebar } = authContent;

// 사이드바 아래 · 좁은 화면 위쪽 막대 오른쪽: 로그인했으면 「내 계정」, 아니면 「로그인」. 로그인을 켜지 않은 배포면 아무것도 없다
export function SidebarAccount({ state }: { state: "in" | "out" | "off" }) {
  if (state === "off") return null;
  const href = state === "in" ? "/app/account" : "/app/login";
  const label = state === "in" ? sidebar.account : sidebar.login;
  return (
    <Link
      href={href}
      className="rounded-sv-pill border border-sv-border px-4 py-2 text-center sv-text-label-13 text-sv-text hover:bg-sv-surface-2 lg:px-2 lg:py-2.5"
    >
      {label}
    </Link>
  );
}
