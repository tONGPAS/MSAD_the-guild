"use client";

import { useEffect, useState } from "react";
import { Bit, type Pose } from "./bit";

//Bit with a speech bubble that types out like RPG dialogue. Clicking Bit while he talks finishes the line;
//clicking again moves to the next one. Screen readers get the whole line at once through the live region.
export function BitSays({ lines, pose = "idle", size = 84, side = "left", className = "" }: { lines: string[]; pose?: Pose; size?: number; side?: "left" | "right"; className?: string }) {
  const [i, setI] = useState(0);
  const [hop, setHop] = useState(0);
  const [shown, setShown] = useState(0);
  const many = lines.length > 1;
  const line = lines[i] ?? "";
  const typing = shown < line.length;

  useEffect(() => {
    if (!typing) return;
    //pause a beat after punctuation, like dialogue boxes do
    const ch = line[shown - 1];
    const t = setTimeout(() => setShown((n) => n + 1), ch && ".!?".includes(ch) ? 220 : ch === "," ? 110 : 24);
    return () => clearTimeout(t);
  }, [shown, typing, line]);

  function next() {
    setHop((h) => h + 1);
    if (typing) return setShown(line.length);
    if (many) {
      setI((n) => (n + 1) % lines.length);
      setShown(0);
    }
  }

  return (
    <div className={`flex items-end gap-3 ${side === "right" ? "flex-row-reverse" : ""} ${className}`}>
      <button
        type="button" onClick={next}
        className="shrink-0 rounded-xl focus-visible:outline-3 focus-visible:outline-brand"
        aria-label={many ? "Bit the slime. Click for another tip" : "Bit the slime"}
        title={many ? "Click Bit for another tip" : undefined}
      >
        <span key={hop} className={`block ${hop ? "talk-hop" : ""}`}>
          <Bit pose={pose} size={size} />
        </span>
      </button>
      <div className={`speech ${side === "right" ? "speech-right" : ""} relative mb-6 max-w-sm min-w-0 flex-1`}>
        <p className="sr-only" aria-live="polite">{line}</p>
        <p aria-hidden key={i} className="tw anim-pop cursor-pointer" onClick={next}>
          <span className="tw-full">{line}</span>
          <span className="tw-typed">{line.slice(0, shown)}{!typing && many && <span className="caret">▼</span>}</span>
        </p>
        {many && <p className="font-pixel mt-1 text-sm text-muted">{i + 1}/{lines.length} · click Bit for more</p>}
      </div>
    </div>
  );
}
