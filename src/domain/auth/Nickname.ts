import { DomainError } from "@/domain/DomainError";

export class NicknameEmptyError extends DomainError {
  readonly code = "nickname_empty";
}

export class NicknameTooLongError extends DomainError {
  readonly code = "nickname_too_long";
}

// 닉네임 — 앞뒤 공백을 떼고 1~20자. 금칙어(사칭) · 보이지 않는 문자는 서버가 최종 판정한다(백엔드 domain/nickname.ts)
export class Nickname {
  static readonly MAX_LENGTH = 20;

  private constructor(private readonly value: string) {}

  static create(raw: string): Nickname {
    const value = raw.trim();
    if (value.length === 0) throw new NicknameEmptyError();
    if (Array.from(value).length > Nickname.MAX_LENGTH) throw new NicknameTooLongError();
    return new Nickname(value);
  }

  equals(other: Nickname): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
