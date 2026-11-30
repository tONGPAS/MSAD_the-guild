import { RANKS, rankProgress } from "@/lib/rules";
import { CROWN, CROWN_PAL, SWORD, SWORD_TIERS } from "@/lib/sprites";
import { Pixels } from "./pixels";

const tierOf = (xp: number) => Math.max(0, RANKS.findLastIndex((r) => xp >= r.min));

//Rank emblem: one sword re-forged at every rank (wood, iron, steel, enchanted, legendary),
//so rank reads as a picture as well as a word
export function RankEmblem({ xp, size = 40 }: { xp: number; size?: number }) {
  const tier = tierOf(xp);
  const pal = SWORD_TIERS[Math.min(tier, SWORD_TIERS.length - 1)];
  return (
    <svg width={size} height={size} viewBox="-0.5 -0.5 13 14" role="img" aria-label={`${rankProgress(xp).label} rank`} className={`px shrink-0 ${pal.glow ?? ""}`}>
      <Pixels rows={SWORD} pal={pal} />
    </svg>
  );
}

//Segmented like a game HUD bar; the segments are decoration, the fill is the real percentage
export function XpBar({ xp, className = "", tall }: { xp: number; className?: string; tall?: boolean }) {
  const p = rankProgress(xp);
  return (
    <div
      className={`relative overflow-hidden rounded-full border border-gold-deep bg-black/25 ${tall ? "h-4" : "h-2.5"} ${className}`}
      role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}
      aria-label={p.next ? `${p.pct}% of the way to ${p.next}` : "Highest rank reached"}
    >
      <div className="xp-fill h-full bg-gold-bright" style={{ width: `${p.pct}%` }} />
      <div aria-hidden className="absolute inset-0" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 calc(10% - 2px), rgb(0 0 0 / 0.28) calc(10% - 2px) 10%)" }} />
    </div>
  );
}

//Compact HUD block used in the header and directory: emblem, rank name, XP in pixel numerals
export function RankSeal({ xp, size = 40 }: { xp: number; size?: number }) {
  const p = rankProgress(xp);
  return (
    <span className="inline-flex items-center gap-2" title={p.next ? `${p.toNext} XP to ${p.next}` : "Highest rank"}>
      <RankEmblem xp={xp} size={size} />
      <span className="leading-tight">
        <span className="glint block font-display text-sm font-bold">{p.label}</span>
        <span className="font-pixel block text-sm opacity-90">{xp} XP</span>
      </span>
    </span>
  );
}

//Faculty sit above every student rank. A display tier only: no XP, badges, or stats behind it,
//so the student data used for the results chapter stays clean.
export const GUILD_MASTER = "Guild Master";

export function CrownEmblem({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-1 -4 18 14" role="img" aria-label={`${GUILD_MASTER} rank`} className="px glow-violet shrink-0">
      <Pixels rows={CROWN} pal={CROWN_PAL} />
    </svg>
  );
}
