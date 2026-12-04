"use client";

import { useActionState, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { AppButton } from "@/components/common/AppButton";
import { authContent } from "@/content/auth.content";
import { OPTIONAL_CONSENTS, REQUIRED_CONSENTS, type ConsentCode } from "@/domain/auth/ConsentItem";
import { saveConsentsAction } from "@/app/app/signup/actions";
import { IDLE } from "@/app/app/_auth/formState";
import { AuthMessage } from "./AuthCard";

const { consent } = authContent;
const BOX = "mt-0.5 size-5 rounded-[6px] border-sv-border-2 bg-sv-surface-2 data-checked:border-sv-accent data-checked:bg-sv-accent data-checked:text-sv-on-accent";

// 필수 · 선택 동의 — 둘을 눈에 띄게 나눈다(선택이 가입 조건처럼 보이지 않게). 선택은 처음에 모두 꺼져 있다
export function ConsentForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(saveConsentsAction, IDLE);
  const [checked, setChecked] = useState<ReadonlySet<ConsentCode>>(new Set());
  const allRequired = REQUIRED_CONSENTS.every((c) => checked.has(c));
  const toggle = (code: ConsentCode, on: boolean) =>
    setChecked((prev) => {
      const s = new Set(prev);
      if (on) s.add(code);
      else s.delete(code);
      return s;
    });
  const setAllRequired = (on: boolean) => REQUIRED_CONSENTS.forEach((c) => toggle(c, on));

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <label className="flex items-center gap-3 rounded-sv-md bg-sv-surface-2 px-4 py-3 sv-text-label-15 text-sv-text">
        <Checkbox checked={allRequired} onCheckedChange={(v) => setAllRequired(v === true)} className={BOX} />
        {consent.all}
      </label>
      <Group title={consent.requiredHeading} codes={REQUIRED_CONSENTS} checked={checked} toggle={toggle} />
      <Group title={consent.optionalHeading} codes={OPTIONAL_CONSENTS} checked={checked} toggle={toggle} />
      <AuthMessage text={state.error} />
      <AppButton type="submit" size="l" disabled={pending || !allRequired}>
        {consent.submit}
      </AppButton>
    </form>
  );
}

function Group(props: { title: string; codes: readonly ConsentCode[]; checked: ReadonlySet<ConsentCode>; toggle: (c: ConsentCode, on: boolean) => void }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 sv-text-label-13 text-sv-text-2">{props.title}</legend>
      {props.codes.map((code) => (
        <label key={code} className="flex items-start gap-3">
          {/* name · value 가 있으면 폼 제출 때 켠 항목만 consent 로 실린다 */}
          <Checkbox name="consent" value={code} checked={props.checked.has(code)} onCheckedChange={(v) => props.toggle(code, v === true)} className={BOX} />
          <span className="flex flex-col gap-0.5">
            <span className="sv-text-label-15 text-sv-text">{consent.items[code].label}</span>
            <span className="sv-text-support-13 break-keep text-sv-text-3">{consent.items[code].desc}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
