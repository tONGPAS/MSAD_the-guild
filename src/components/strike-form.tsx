"use client";

import { useActionState } from "react";
import { strikeBoss, type StrikeState } from "@/modules/challenges/actions";
import { SubmitButton } from "./submit-button";

//Name the line, explain the bug, strike
export function StrikeForm({ id, lines, missesLeft }: { id: string; lines: number; missesLeft: number }) {
  const [state, action] = useActionState<StrikeState, FormData>(strikeBoss.bind(null, id), {});
  return (
    <form action={action} className="panel space-y-3 p-4">
      <h2 className="text-xl font-bold">Strike the boss</h2>
      <p className="text-sm text-muted">Find a bug in the code, name its line and explain it. If you&apos;re the first to find it, it takes a chunk of the boss&apos;s HP.</p>
      {state.error && <p role="alert" className="rounded-xl bg-danger-soft p-2 text-sm text-danger">{state.error}</p>}
      <div>
        <label htmlFor="line" className="field-label">Line number</label>
        <input id="line" name="line" type="number" inputMode="numeric" required min={1} max={lines} className="field w-28" />
      </div>
      <div>
        <label htmlFor="body" className="field-label">What&apos;s wrong there?</label>
        <textarea id="body" name="body" required rows={3} maxLength={500} className="field" placeholder="e.g. The loop uses <= so it writes one past the end of the array." />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending="Striking..." className="btn-primary">Strike!</SubmitButton>
        <span className="text-sm text-muted">{missesLeft} {missesLeft === 1 ? "miss" : "misses"} left</span>
      </div>
    </form>
  );
}
