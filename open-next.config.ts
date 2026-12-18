import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// 빌드할 때 미리 만든 페이지(소개 · 처리방침 · 계정 삭제 안내 · 가이드 목록과 글 · 사이트맵)를 요청마다 다시 그리지 않고
// 정적 자산에서 읽어 준다 (40-deploy §7, 2026-12-18).
// 이유: 캐시가 없으면 정적인 페이지도 요청마다 서버에서 그려 CPU를 35~70ms 쓴다. Worker의 CPU 한도를 넘겨 요청이 끊기고
//       (exceededCpu), 끊긴 요청이 남긴 약속 때문에 같은 인스턴스의 다음 요청이 500이 됐다.
// - staticAssetsIncrementalCache: 읽기 전용이다. 재검증(revalidate)을 쓰는 페이지가 생기면 R2 · KV 캐시로 바꿔야 한다
// - enableCacheInterception: 캐시에 있는 페이지는 Next 서버를 거치지 않고 바로 준다(PPR을 쓰면 꺼야 한다)
// /app 기록 체험판과 API는 요청마다 그리는 화면이라 이 캐시와 상관없다
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
