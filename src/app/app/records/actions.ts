"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DailyRecordLimitError, ImageUploadError, InvalidRecordError, RecordLockedError, RecordNotFoundError } from "@/domain/record/errors";
import type { RecordDraft, RecordFieldErrors } from "@/domain/record/RecordEntry";
import { actRecords } from "@/app/app/_records/server";

// 기록 쓰기 Server Actions (70-mvp-records §3). FormData → 서비스, 도메인 오류 → code 결과. 문구 변환은 화면(errorMessage)이 한다
// 로그인했으면 그 계정의 서버 기록에, 아니면 공개 체험판에 쓴다(85-login 5-2 — actRecords 가 고른다)
// 로그에는 오류 종류만 남긴다(금액 · 내용 · 메모 금지, §8-3)

export type RecordActionResult = { errors?: RecordFieldErrors; formError?: string };

const DRAFT_FIELDS: (keyof RecordDraft)[] = ["kind", "amount", "date", "categoryId", "title", "paymentMethod", "cardName", "reason", "feeling", "memo"];

const readDraft = (f: FormData) => Object.fromEntries(DRAFT_FIELDS.map((k) => [k, String(f.get(k) ?? "")])) as RecordDraft;

const readImage = async (f: FormData): Promise<Uint8Array | null> => {
  const file = f.get("image");
  return file instanceof File && file.size > 0 ? new Uint8Array(await file.arrayBuffer()) : null;
};

/** 쓰기 요청 제한(M15). IP는 판단에만 쓰고 저장하지 않는다. 로그인한 계정은 백엔드가 사용자마다 제한한다 */
const allowed = async (limiter: { allow: (ip: string) => Promise<boolean> }) =>
  limiter.allow((await headers()).get("cf-connecting-ip") ?? "local");

const toResult = (e: unknown): RecordActionResult => {
  if (e instanceof InvalidRecordError) return { errors: e.errors };
  if (e instanceof ImageUploadError || e instanceof RecordLockedError || e instanceof DailyRecordLimitError) return { formError: e.code };
  console.error("[records] SAVE_FAILED", e instanceof Error ? e.name : typeof e);
  return { formError: "SERVER_ERROR" };
};

export async function createRecord(formData: FormData): Promise<RecordActionResult> {
  const result = await actRecords("/app/records/new", async (server): Promise<RecordActionResult | { id: string }> => {
    if (!(await allowed(server.limiter))) return { formError: "RATE_LIMITED" };
    try {
      // 로그인한 계정은 사진을 받지 않는다. clientId: 폼을 열 때 만든 번호 — 다시 눌러도 서버에 두 번 생기지 않는다
      const account = server.mode === "account";
      const image = account ? null : await readImage(formData);
      const clientId = account ? String(formData.get("clientId") ?? "") : null;
      return { id: (await server.create.execute({ draft: readDraft(formData), image, clientId })).id };
    } catch (e) {
      return toResult(e);
    }
  });
  if (!("id" in result)) return result;
  redirect(`/app/records/${result.id}?done=created`);
}

/** 수정: 그사이 지워졌으면 상세 주소로 보내 없는 기록 안내를 보여 준다 (§4-4) */
export async function updateRecord(id: string, formData: FormData): Promise<RecordActionResult> {
  const result = await actRecords(`/app/records/${id}/edit`, async (server): Promise<RecordActionResult | "gone" | "done"> => {
    if (!(await allowed(server.limiter))) return { formError: "RATE_LIMITED" };
    const account = server.mode === "account";
    try {
      await server.update.execute({ id, draft: readDraft(formData), image: account ? null : await readImage(formData), removeImage: !account && formData.get("removeImage") === "1" });
      return "done";
    } catch (e) {
      return e instanceof RecordNotFoundError ? "gone" : toResult(e);
    }
  });
  if (result === "gone") redirect(`/app/records/${id}`);
  if (result !== "done") return result;
  redirect(`/app/records/${id}?done=updated`);
}

/** 삭제: 성공 · 이미 지워짐 모두 목록으로, 실패는 확인 창에 E11 (§4-5). 하루 마무리를 한 날의 기록은 지울 수 없다 */
export async function deleteRecord(id: string): Promise<RecordActionResult> {
  const result = await actRecords(`/app/records/${id}`, async (server): Promise<RecordActionResult | "deleted" | "gone"> => {
    if (!(await allowed(server.limiter))) return { formError: "RATE_LIMITED" };
    try {
      await server.remove.execute(id);
      return "deleted";
    } catch (e) {
      if (e instanceof RecordNotFoundError) return "gone";
      if (e instanceof RecordLockedError) return { formError: e.code };
      console.error("[records] DELETE_FAILED", e instanceof Error ? e.name : typeof e);
      return { formError: "DELETE_FAILED" };
    }
  });
  if (typeof result !== "string") return result;
  redirect(`/app/records?done=${result}`);
}
