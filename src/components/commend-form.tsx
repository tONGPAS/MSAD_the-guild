"use client";

import { useActionState, useState } from "react";
import { commendStudent, type CommendState } from "@/modules/commend/actions";
import { COMMEND_XP } from "@/lib/rules";
import { SubmitButton } from "./submit-button";

//Guild Master only: recognise this student with a reason and bonus XP
export function CommendForm({ studentId, name }: { studentId: string; name: string }) {
  const [state, action] = useActionState<CommendState, FormData>(commendStudent.bind(null, studentId), {});
  const [open, setOpen] = useState(false);
  if (state.done) return <p role="status" className="panel anim-pop border-gold p-4 font-bold text-gold">Commendation sent. {name} has been notified.</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn-gold">Commend {name.split(" ")[0]}</button>;
  return (
    <form action={action} className="panel space-y-3 border-gold p-4">
      <h2 className="text-xl font-bold">Guild Master&apos;s Commendation</h2>
      {state.error && <p role="alert" className="rounded-xl bg-danger-soft p-2 text-sm text-danger">{state.error}</p>}
      <div>
        <label htmlFor="reason" className="field-label">What did they do well?</label>
        <input id="reason" name="reason" required minLength={10} maxLength={200} className="field" placeholder="e.g. Clear, kind review that spotted the memory leak" />
        <p className="mt-1 text-sm text-muted">Shown on their profile, so the whole Guild sees it.</p>
      </div>
      <fieldset>
        <legend className="field-label">Bonus XP</legend>
        <div className="flex gap-2">
          {COMMEND_XP.map((x, i) => (
            <label key={x} className="cursor-pointer">
              <input type="radio" name="xp" value={x} defaultChecked={i === 0} className="peer sr-only" />
              <span className="font-pixel block rounded-xl border-2 border-b-4 border-line bg-surface px-4 py-1 text-lg peer-checked:border-gold peer-checked:bg-gold-soft peer-checked:text-gold peer-focus-visible:outline-3 peer-focus-visible:outline-gold">+{x}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending="Sending..." className="btn-gold">Send commendation</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
