"use client";

import { useActionState } from "react";
import { Field, inputClass } from "@/components/app/Field";
import { AppButton } from "@/components/common/AppButton";
import { authContent } from "@/content/auth.content";
import { saveNicknameAction } from "@/app/app/signup/actions";
import { IDLE } from "@/app/app/_auth/formState";

const { nickname } = authContent;

// 닉네임 — 길이만 여기서 막고(20자), 금칙어는 서버가 판정해 문장을 돌려준다
export function NicknameForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(saveNicknameAction, IDLE);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field id="nickname" label={nickname.label} required error={state.error}>
        <input
          id="nickname"
          name="nickname"
          maxLength={20}
          autoComplete="nickname"
          placeholder={nickname.placeholder}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "nickname-error" : undefined}
          className={`${inputClass(!!state.error)} h-11.5 sv-text-body-15`}
        />
      </Field>
      <AppButton type="submit" size="l" disabled={pending}>
        {nickname.submit}
      </AppButton>
    </form>
  );
}
