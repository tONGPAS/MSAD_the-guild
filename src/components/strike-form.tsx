"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { strikeBoss, type StrikeState } from "@/modules/challenges/actions";
import { BOSS } from "@/modules/challenges/templates";
import { SubmitButton } from "./submit-button";
import { WordCount } from "./word-count";

//Name the line, explain the bug, strike. Clicking a line in the boss's code fills in the line number.
export function StrikeForm({ id, lines, missesLeft }: { id: string; lines: number; missesLeft: number }) {
  const [state, action] = useActionState<StrikeState, FormData>(strikeBoss.bind(null, id), {});
  const [line, setLine] = useState("");
  const [body, setBody] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const code = document.querySelector("[data-pick-lines] .code-editor");
    if (!code) return;
    const rows = [...code.querySelectorAll<HTMLElement>(".line")];
    const onClick = (e: Event) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>(".line");
      const n = row ? rows.indexOf(row) + 1 : 0;
      if (n < 1) return;
      rows.forEach((r) => r.classList.toggle("line-picked", r === row));
      setLine(String(n));
      bodyRef.current?.focus({ preventScroll: true });
    };
    code.classList.add("pickable");
    code.addEventListener("click", onClick);
    return () => code.removeEventListener("click", onClick);
  }, []);

  return (
    <form action={action} className="panel space-y-3 p-4">
      <h2 className="text-xl font-bold">Strike the boss</h2>
      <p className="text-sm text-muted">Find a bug in the code, name its line and explain it. If you&apos;re the first to find it, it takes a chunk of the boss&apos;s HP. <span className="font-semibold text-ink">Tip: click a line in the code to pick it.</span></p>
      {state.error && <p role="alert" className="rounded-xl bg-danger-soft p-2 text-sm text-danger">{state.error}</p>}
      <div>
        <label htmlFor="line" className="field-label">Line number</label>
        <input id="line" name="line" type="number" inputMode="numeric" required min={1} max={lines} value={line} onChange={(e) => setLine(e.target.value)} className="field w-28" />
      </div>
      <div>
        <label htmlFor="body" className="field-label">What&apos;s wrong there?</label>
        <textarea ref={bodyRef} id="body" name="body" required rows={3} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} aria-describedby="body-count" className="field" placeholder="e.g. The loop uses <= so it writes one past the end of the array." />
        <WordCount id="body-count" text={body} min={BOSS.minWords} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending="Striking..." className="btn-primary">Strike!</SubmitButton>
        <span className="text-sm text-muted">{missesLeft} {missesLeft === 1 ? "miss" : "misses"} left</span>
      </div>
    </form>
  );
}
