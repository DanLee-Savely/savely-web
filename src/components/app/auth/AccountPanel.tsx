"use client";

import { useActionState, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { AppButton } from "@/components/common/AppButton";
import { authContent } from "@/content/auth.content";
import { closeAccountAction, logoutAction } from "@/app/app/account/actions";
import { IDLE } from "@/app/app/_auth/formState";
import { AuthMessage } from "./AuthCard";

const { account } = authContent;

// 내 계정 — 닉네임 · 연결된 로그인 · 로그아웃 · 계정 삭제(확인란을 켜야 버튼이 열린다)
export function AccountPanel({ nickname, providers }: { nickname: string; providers: string[] }) {
  const [state, close, pending] = useActionState(closeAccountAction, IDLE);
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 sv-text-body-15">
        <dt className="text-sv-text-2">{account.nickname}</dt>
        <dd className="text-sv-text">{nickname}</dd>
        <dt className="text-sv-text-2">{account.connected}</dt>
        <dd className="text-sv-text">{providers.map((p) => account.providerNames[p] ?? p).join(" · ")}</dd>
      </dl>
      <form action={logoutAction}>
        <AppButton type="submit" variant="outline" className="w-full">
          {account.logout}
        </AppButton>
      </form>
      <form action={close} className="flex flex-col gap-3 border-t border-sv-border-2 pt-6">
        <h2 className="sv-text-label-15 text-sv-text">{account.closeHeading}</h2>
        <p className="sv-text-support-13 break-keep text-sv-text-2">{account.closeDesc}</p>
        <label className="flex items-start gap-3 sv-text-support-13 text-sv-text-2">
          <Checkbox
            name="confirm"
            value="yes"
            checked={confirmed}
            onCheckedChange={(v) => setConfirmed(v === true)}
            className="mt-0.5 size-5 rounded-[6px] border-sv-border-2 bg-sv-surface-2 data-checked:border-sv-danger data-checked:bg-sv-danger data-checked:text-sv-on-accent"
          />
          {account.closeConfirm}
        </label>
        <AuthMessage text={state.error} />
        <AppButton type="submit" variant="outline-danger" disabled={!confirmed || pending}>
          {account.close}
        </AppButton>
      </form>
    </div>
  );
}
