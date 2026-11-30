import { BIT_BODY, BIT_EYES, BIT_HEAD, BIT_PAL, stack } from "@/lib/sprites";
import { Pixels } from "./pixels";

//Bit, the Guild slime, as a pixel sprite. Fixed palette so he looks the same in light and dark.
export type Pose = "idle" | "wave" | "think" | "cheer" | "alert" | "sleep";

const MOTION: Record<Pose, string> = { idle: "bit-squish", wave: "bit-bounce", think: "bit-squish", cheer: "bit-bounce", alert: "bit-hop", sleep: "bit-breathe" };
//Little pixel signs that float beside him: ? when thinking, z when asleep, ! when alert
const SIGN: Partial<Record<Pose, { rows: string[]; pal: Record<string, string> }>> = {
  think: { rows: [".vv.", "...v", "..v.", "....", "..v."], pal: { v: "#a78bfa" } },
  sleep: { rows: ["vvv", "..v", ".v.", "vvv"], pal: { v: "#67e8f9" } },
  alert: { rows: ["G", "G", "G", ".", "G"], pal: { G: "#fde047" } },
};
const SPARKS = [".G.", "GWG", ".G."];

//stage: how far the Guild has grown Bit (CR-02). 0 Hatchling, 1 Squire, 2 Knight, 3 Champion.
export function Bit({ pose = "idle", size = 120, className = "", still, stage = 1 }: { pose?: Pose; size?: number; className?: string; still?: boolean; stage?: 0 | 1 | 2 | 3 }) {
  const head = BIT_HEAD[stage];
  const eyesOff = BIT_BODY.map((r, i) => (i === 7 || i === 8 ? r.replace(/[wk]/g, "c") : r));
  const body = stack(16, 23, [{ rows: eyesOff, y: 7 }, { rows: head.rows, y: head.y }, ...(head.plume ? [{ rows: head.plume, y: 0 }] : [])]);
  const e = BIT_EYES[pose];
  const eyes = e.map((row) => {
    const line = Array<string>(16).fill(".");
    [...row].forEach((ch, j) => { line[3 + j] = ch; line[12 - j] = ch; });
    return line.join("").replace(/c/g, ".");
  });
  const anim = (cls: string) => (still ? undefined : cls);
  const sign = SIGN[pose];
  return (
    <svg width={size} height={(size * 24) / 22} viewBox="-3 -1 22 24" role="img" aria-label="Bit the slime" className={`px shrink-0 ${stage === 3 ? "glow-violet" : "glow-cyan"} ${className}`}>
      <rect x="2" y="22" width="12" height="1" fill="rgb(20 18 54 / 0.25)" />
      <g className={anim(MOTION[pose])}>
        <Pixels rows={body} pal={BIT_PAL} />
        <g className={anim(pose === "sleep" || pose === "cheer" || pose === "wave" ? "" : "bit-blink")}>
          <Pixels rows={eyes} pal={BIT_PAL} y={14} />
        </g>
      </g>
      {sign && <g className={anim("bit-float")}><Pixels rows={sign.rows} pal={sign.pal} x={16} y={2} /></g>}
      {(pose === "cheer" || pose === "wave" || stage === 3) && (
        <g className={anim("bit-twinkle")}>
          <Pixels rows={SPARKS} pal={{ G: "#fde047", W: "#ffffff" }} x={-3} y={5} />
          <Pixels rows={SPARKS} pal={{ G: "#a5f3fc", W: "#ffffff" }} x={16} y={9} />
        </g>
      )}
    </svg>
  );
}
