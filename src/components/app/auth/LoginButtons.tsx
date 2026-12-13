import { AppButton } from "@/components/common/AppButton";
import { authContent } from "@/content/auth.content";
import type { AuthProvider } from "@/domain/auth/AuthProvider";

// 로그인 버튼 — 제공자 시작 주소로 가는 링크(이동이라 <a>). 제공자 상표 색은 쓰지 않는다(토큰 색만)
export function LoginButtons({ providers, next }: { providers: readonly AuthProvider[]; next: string }) {
  return (
    <div className="flex flex-col gap-3">
      {providers.map((p) => (
        <AppButton key={p} asChild variant="outline" size="l" className="w-full">
          {/* 서버 라우트로 가는 전체 이동이라 Link(클라이언트 이동) 대신 a 를 쓴다 */}
          <a href={`/app/auth/${p}/start?${new URLSearchParams({ next })}`}>{authContent.login.providers[p]}</a>
        </AppButton>
      ))}
    </div>
  );
}
