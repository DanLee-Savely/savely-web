// 로그인 뒤 돌아갈 주소. 사용자가 고칠 수 있는 값(?next=)이라 /app 아래 같은 사이트 경로만 받는다
// SAFETY: 열린 리다이렉트 방지 — //evil.com · /\evil.com · https://… · /home 바깥은 모두 /app 으로 바꾼다
export class ReturnPath {
  static readonly DEFAULT = "/app";

  private constructor(private readonly path: string) {}

  static of(raw: string | null | undefined): ReturnPath {
    if (!raw) return new ReturnPath(ReturnPath.DEFAULT);
    const safe =
      raw.startsWith("/app") &&
      !raw.startsWith("//") &&
      !raw.includes("\\") &&
      !/[\u0000-\u001f\u007f]/.test(raw) &&
      (raw.length === 4 || raw[4] === "/" || raw[4] === "?");
    return new ReturnPath(safe ? raw : ReturnPath.DEFAULT);
  }

  toString(): string {
    return this.path;
  }
}
