import { MARK, MARK_PAL } from "@/lib/sprites";
import { Pixels } from "./pixels";

//The guild's mark: a violet pixel banner with a code bracket, hung from a gold rod
export function GuildMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 15) / 13} viewBox="-0.5 -0.5 13 15" aria-hidden className="px glow-violet">
      <Pixels rows={MARK} pal={MARK_PAL} />
    </svg>
  );
}
