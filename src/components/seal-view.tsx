import { XP } from "@/lib/rules";

//A wax seal: the Guild Master's mark on a comment
export function SealIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <path d="M12 1.5l2.4 1.7 2.9-.3 1.2 2.7 2.7 1.2-.3 2.9 1.7 2.4-1.7 2.4.3 2.9-2.7 1.2-1.2 2.7-2.9-.3L12 22.5l-2.4-1.7-2.9.3-1.2-2.7-2.7-1.2.3-2.9L1.5 12l1.7-2.4-.3-2.9 2.7-1.2 1.2-2.7 2.9.3z" fill="var(--color-brand)" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="var(--color-gold-bright)" strokeWidth="1.6" />
      <path d="M9.2 12.2l2 2 3.8-4.2" fill="none" stroke="var(--color-gold-bright)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

//How a sealed comment reads to everyone who can see the review
export function SealView({ seal, note, viewerIsAuthor }: { seal: "ENDORSED" | "CORRECTED"; note: string | null; viewerIsAuthor: boolean }) {
  if (seal === "ENDORSED") {
    return (
      <div className="mt-3 flex flex-wrap items-start gap-2 rounded-xl bg-gold-soft px-3 py-2">
        <SealIcon />
        <div className="min-w-0 text-sm">
          <p className="font-bold text-gold">Endorsed by the Guild Master{viewerIsAuthor ? ` · +${XP.SEAL_ENDORSED} XP` : ""}</p>
          {note && <p className="mt-0.5 whitespace-pre-wrap text-ink">{note}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 flex items-start gap-2 rounded-xl border-2 border-brand/30 bg-brand-soft px-3 py-2">
      <SealIcon />
      <div className="min-w-0 text-sm">
        <p className="font-bold text-brand">Guild Master&apos;s correction</p>
        <p className="mt-0.5 whitespace-pre-wrap text-ink">{note}</p>
      </div>
    </div>
  );
}
