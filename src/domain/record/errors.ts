import { DomainError } from "../DomainError";
import type { RecordFieldErrors } from "./RecordEntry";

// 기록 도메인 오류 (70-mvp-records §7). 화면 문구 변환은 app/app/records/actions.ts 한 곳에서만 한다

export class AmountRequiredError extends DomainError {
  readonly code = "AMOUNT_REQUIRED";
}

export class InvalidAmountError extends DomainError {
  readonly code = "INVALID_AMOUNT";
}

export class DateRequiredError extends DomainError {
  readonly code = "DATE_REQUIRED";
}

export class InvalidDateError extends DomainError {
  readonly code = "INVALID_DATE";
}

export class FutureDateError extends DomainError {
  readonly code = "FUTURE_DATE";
}

export class InvalidCategoryError extends DomainError {
  readonly code = "INVALID_CATEGORY";
}

/** 구분 · 결제수단 · 왜 썼나요 · 기분이 목록 밖 값 (정상 화면에서는 생기지 않음) */
export class InvalidOptionError extends DomainError {
  readonly code = "INVALID_OPTION";
}

export class TextTooLongError extends DomainError {
  readonly code = "TEXT_TOO_LONG";
}

export class InvalidImageTypeError extends DomainError {
  readonly code = "INVALID_IMAGE_TYPE";
}

export class ImageTooLargeError extends DomainError {
  readonly code = "IMAGE_TOO_LARGE";
}

export class ImageUploadError extends DomainError {
  readonly code = "IMAGE_UPLOAD_FAILED";
}

export class RecordNotFoundError extends DomainError {
  readonly code = "RECORD_NOT_FOUND";
}

/** 하루 마무리를 한 날의 기록은 지우거나 날짜를 옮길 수 없다(로그인한 계정, 백엔드 settled_record_locked) */
export class RecordLockedError extends DomainError {
  readonly code = "RECORD_LOCKED";
}

/** 하루에 남길 수 있는 기록 수를 넘었다(로그인한 계정, 백엔드 daily_record_limit_exceeded) */
export class DailyRecordLimitError extends DomainError {
  readonly code = "DAILY_RECORD_LIMIT";
}

/** 칸별 오류 모음. 값은 위 오류들의 code */
export class InvalidRecordError extends DomainError {
  readonly code = "INVALID_RECORD";

  constructor(readonly errors: RecordFieldErrors) {
    super();
  }
}
