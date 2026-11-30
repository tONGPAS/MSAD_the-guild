"use client";

import { useState } from "react";

//Copies the submitted code exactly as written, for pasting into an editor to test
export function CopyButton({ text, label = "Copy code" }: { text: string; label?: string }) {
  const [done, setDone] = useState<"ok" | "fail" | null>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone("ok");
    } catch {
      setDone("fail");
    }
    setTimeout(() => setDone(null), 1600);
  }
  return (
    <button type="button" onClick={copy} className="rounded-lg border border-line bg-surface px-2.5 py-0.5 text-sm font-semibold hover:border-brand hover:text-brand" aria-live="polite">
      {done === "ok" ? "Copied!" : done === "fail" ? "Press Ctrl+C" : label}
    </button>
  );
}
