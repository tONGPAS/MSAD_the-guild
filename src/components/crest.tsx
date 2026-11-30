import { SHIELD } from "@/lib/sprites";
import { Pixels } from "./pixels";

//A shield per person, so people are recognisable at a glance (the person-to-person part of the Guild).
//Colour comes from the id, so it never changes, and only uses theme tokens so it works in light and dark.
const TINCTURES = ["var(--brand)", "var(--rare)", "var(--epic)", "var(--common)", "var(--gold)"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter((p) => /^[A-Za-z]/.test(p));
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

//A pixel heraldic shield in the person's colour, with their initials on it. Your own gets a gold rim.
export function Crest({ id, name, size = 40, ring }: { id: string; name: string; size?: number; ring?: boolean }) {
  const fill = TINCTURES[hash(id) % TINCTURES.length];
  const pal = { o: ring ? "#fde047" : "#1a1236", f: fill, F: `color-mix(in srgb, ${fill} 60%, white)` };
  return (
    <svg width={size} height={(size * 16) / 14} viewBox="0 0 14 16" aria-hidden className={`px shrink-0 ${ring ? "glow-violet" : ""}`}>
      <Pixels rows={SHIELD} pal={pal} />
      <text x="7" y="9.6" textAnchor="middle" fontSize="6" fontWeight="700" fontFamily="var(--font-display)" fill="#fff" style={{ letterSpacing: "-0.2px", textRendering: "geometricPrecision" }}>
        {initials(name)}
      </text>
    </svg>
  );
}
