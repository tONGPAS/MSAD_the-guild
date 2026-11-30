import Link from "next/link";
import { BOSSES, bossKind, stack } from "@/lib/sprites";
import { Pixels } from "./pixels";

//A boss is a C bug turned pixel monster; which one comes from the boss's name (see bossKind).
//mood "hit" flashes and shakes it once; "defeated" drains its colour and closes its eyes.
export function BossSprite({ size = 120, mood = "idle", name = "" }: { size?: number; mood?: "idle" | "hit" | "defeated"; name?: string }) {
  const kind = bossKind(name);
  const b = BOSSES[kind];
  const down = mood === "defeated";
  const rows = stack(24, 20, [{ rows: b.rows }, ...b.glitch.map(([x, y, c]) => ({ rows: [c === "." ? "" : c], x, y }))]);
  const grid = rows.map((r, y) => [...r].map((ch, x) => (b.glitch.some(([gx, gy, gc]) => gc === "." && gx === x && gy === y) ? "." : down && b.eyes.some(([ex, ey]) => ex === x && ey === y) ? "k" : ch)).join(""));
  return (
    <svg width={size} height={(size * 21) / 24} viewBox="0 -1 24 21" role="img" aria-label={down ? `${name || "The boss"}, defeated` : name || "The boss"} className={`px shrink-0 ${mood === "hit" ? "boss-hit glow-red" : down ? "boss-defeated" : "boss-idle glow-red"}`}>
      <Pixels rows={grid} pal={b.pal} />
    </svg>
  );
}

//The boss's health: one chunk per planted bug, so every hit visibly takes a piece
export function BossHp({ total, found, compact }: { total: number; found: number; compact?: boolean }) {
  const left = Math.max(0, total - found);
  return (
    <div>
      <div className={`mb-1 flex items-baseline justify-between ${compact ? "text-sm" : ""}`}>
        <span className="font-bold">{left === 0 ? "Defeated" : "Boss HP"}</span>
        <span className="font-pixel text-lg">{left === 0 ? `${found}/${total} found` : `${left}/${total}`}</span>
      </div>
      <div className="flex gap-1" role="meter" aria-valuenow={left} aria-valuemin={0} aria-valuemax={total} aria-label={`Boss HP: ${left} of ${total} bugs left`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-4 flex-1 rounded-full border ${i < left ? "border-danger/60 bg-danger" : "border-line bg-sunken"}`} />
        ))}
      </div>
    </div>
  );
}

//The big banner a boss gets at the top of the student's Challenges page: a night arena panel that
//looks the same in light and dark mode, so the boss always stands out from the regular cards
export function BossBanner({ c }: { c: { id: string; title: string; description: string; xpReward: number; bossTotal: number; bossFound: number; bossMine: number; msLeft: number } }) {
  const defeated = c.bossTotal > 0 && c.bossFound >= c.bossTotal;
  const days = Math.max(0, Math.ceil(c.msLeft / 86_400_000));
  return (
    <Link
      href={`/challenges/${c.id}`}
      className="group relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-[#2e2560] p-5 text-[#ecebff] shadow-[0_20px_40px_-24px_rgba(109,74,255,0.7)] transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 sm:flex-row sm:items-center"
      style={{ background: "radial-gradient(circle at 12% 40%, #3b1f7a 0%, #1a1236 50%, #0d0b1c 100%)" }}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "repeating-linear-gradient(135deg, transparent 0 14px, rgba(167,139,250,0.07) 14px 15px)" }} />
      <div className="relative self-center">
        <BossSprite size={136} name={c.title} mood={defeated ? "defeated" : "idle"} />
      </div>
      <div className="relative min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-[#ffb020] px-2.5 py-0.5 font-bold text-[#241500]">{defeated ? "Defeated" : "Boss battle"}</span>
          {!defeated && <span className="text-[#b9b6d9]">{days === 1 ? "1 day left" : `${days} days left`}</span>}
          <span className="font-pixel ml-auto text-lg text-[#ffc04d]">+{c.xpReward} XP loot</span>
        </div>
        <p className="font-display text-2xl leading-tight font-bold text-white">{c.title}</p>
        <p className="line-clamp-2 text-[#b9b6d9]">{c.description}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-bold">{defeated ? "Bugs found" : "Boss HP"}</span>
          <span className="font-pixel text-lg">{defeated ? `${c.bossFound}/${c.bossTotal}` : `${Math.max(0, c.bossTotal - c.bossFound)}/${c.bossTotal}`}</span>
          <span className="text-sm text-[#b9b6d9]">{c.bossMine > 0 ? `You landed ${c.bossMine} hit${c.bossMine === 1 ? "" : "s"}` : defeated ? "You missed this one" : "No hits from you yet"}</span>
        </div>
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: c.bossTotal }, (_, i) => (
            <span key={i} className={`h-4 flex-1 rounded-full border ${i < c.bossTotal - c.bossFound ? "border-[#ff6b8b]/40 bg-[#e11d48]" : "border-[#2e2560] bg-[#0d0b1c]"}`} />
          ))}
        </div>
      </div>
      <span className="btn-gold relative self-start sm:self-center">{defeated ? "See the battle" : "Join the fight"}</span>
    </Link>
  );
}
