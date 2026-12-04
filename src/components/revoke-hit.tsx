"use client";

import { useActionState, useState } from "react";
import { revokeBossHit, type RevokeState } from "@/modules/challenges/actions";
import { SubmitButton } from "./submit-button";

//Guild Master: take back a boss hit whose explanation doesn't show the student understood the bug
export function RevokeHit({ challengeId, bug, name }: { challengeId: string; bug: number; name: string }) {
  const [state, action] = useActionState<RevokeState, FormData>(revokeBossHit.bind(null, challengeId, bug), {});
  const [open, setOpen] = useState(false);
  if (state.done) return <p role="status" className="mt-2 text-sm font-semibold text-ok">Hit revoked. The bug is back in play and {name.split(" ")[0]} has been told why.</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm mt-2">Revoke hit</button>;
  return (
    <form action={action} className="mt-2 space-y-2">
      {state.error && <p role="alert" className="rounded-xl bg-danger-soft p-2 text-sm text-danger">{state.error}</p>}
      <label htmlFor={`why-${bug}`} className="field-label">Why doesn&apos;t this hit count?</label>
      <textarea id={`why-${bug}`} name="reason" rows={2} required minLength={10} maxLength={300} className="field text-sm" placeholder="e.g. The explanation doesn't say what's wrong on the line." />
      <p className="text-sm text-muted">The boss heals 1 HP and the strike counts as a miss. {name.split(" ")[0]} gets your reason.</p>
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending="Revoking..." className="btn-primary btn-sm">Revoke hit</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">Cancel</button>
      </div>
    </form>
  );
}
