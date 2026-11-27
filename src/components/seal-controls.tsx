"use client";

import { useActionState, useState } from "react";
import { sealComment, type SealState } from "@/modules/seal/actions";
import { SubmitButton } from "./submit-button";
import { SealIcon } from "./seal-view";

//Guild Master's tools under a peer comment: endorse it, or write a correction
export function SealControls({ questId, commentId }: { questId: string; commentId: string }) {
  const action = sealComment.bind(null, questId, commentId);
  const [endorse, endorseAction] = useActionState<SealState, FormData>(action, {});
  const [correct, correctAction] = useActionState<SealState, FormData>(action, {});
  const [open, setOpen] = useState(false);
  const error = endorse.error ?? correct.error;
  if (endorse.done || correct.done) return null;
  return (
    <div className="mt-3 rounded-xl border-2 border-dashed border-gold/50 bg-gold-soft/40 p-3">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-gold"><SealIcon size={16} /> Guild Master&apos;s Seal</p>
      {error && <p role="alert" className="mb-2 rounded-xl bg-danger-soft p-2 text-sm text-danger">{error}</p>}
      {!open ? (
        <div className="flex flex-wrap gap-2">
          <form action={endorseAction}>
            <input type="hidden" name="kind" value="ENDORSED" />
            <SubmitButton pending="Endorsing..." className="btn-gold btn-sm">Endorse, it&apos;s right</SubmitButton>
          </form>
          <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm">Correct it</button>
        </div>
      ) : (
        <form action={correctAction} className="space-y-2">
          <input type="hidden" name="kind" value="CORRECTED" />
          <label htmlFor={`fix-${commentId}`} className="field-label">What is actually right?</label>
          <textarea id={`fix-${commentId}`} name="note" rows={3} required minLength={10} maxLength={1000} className="field" placeholder="e.g. strcpy is fine here because the buffer is sized from strlen. The real problem is the missing free() on line 12." />
          <p className="text-sm text-muted">Shown under the comment to both students. Corrections cost nobody XP.</p>
          <div className="flex flex-wrap gap-2">
            <SubmitButton pending="Saving..." className="btn-primary btn-sm">Add correction</SubmitButton>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
