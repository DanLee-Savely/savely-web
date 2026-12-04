"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { SettleResultView } from "@/application/settle/SettleServices";
import { settleDayAction } from "@/app/app/settle/actions";
import { settleContent, settleToastText } from "@/content/settle.content";

// 하루 마무리 흐름(85-login §11): 돌아보기 창 → 마무리 → 보상이 있으면 결과 창, 없으면 짧은 알림 → 달력 다시 읽기.
// 실패하면 돌아보기 창 안에 그대로 알린다(성공한 척하지 않는다). 두 번 눌러도 한 번만 보낸다
export function useSettleDay(date: string) {
  const router = useRouter();
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SettleResultView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const sending = useRef(false);

  const finish = (message: string | null, rewarded: SettleResultView | null) => {
    setReviewing(false);
    setResult(rewarded);
    setToast(message);
    router.refresh();
  };

  const confirm = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const res = await settleDayAction(date).catch(() => null);
    sending.current = false;
    setBusy(false);
    if (res?.ok) return finish(res.result.total > 0 ? null : settleToastText(res.result), res.result.total > 0 ? res.result : null);
    // 이미 마무리한 날 — 실패가 아니다. 달력을 다시 읽어 마무리 완료로 보여 준다
    if (res?.already) return finish(res.message ?? settleContent.toast.alreadyRewarded, null);
    setError(res?.message ?? (res?.code === "NOT_OPEN" ? settleContent.errors.notOpen : settleContent.errors.failed));
  };

  return {
    reviewing,
    open: () => (setError(null), setReviewing(true)),
    close: () => !busy && setReviewing(false),
    busy,
    error,
    confirm,
    result,
    closeResult: () => setResult(null),
    toast,
    clearToast: () => setToast(null),
  };
}
