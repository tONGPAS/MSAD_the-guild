import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/auth/session";
import { reviewsToCheck } from "@/modules/seal/service";
import { formatRef } from "@/lib/rules";
import { ago } from "@/lib/time";
import { Crest } from "@/components/crest";
import { SealIcon } from "@/components/seal-view";
import { BitSays } from "@/components/bit-says";

export const metadata: Metadata = { title: "Review checks" };

//CR-03: where a Guild Master spot-checks peer feedback before a wrong idea spreads
export default async function ReviewChecksPage({ searchParams }: PageProps<"/faculty/reviews">) {
  await requireUser({ role: "FACULTY" });
  const all = (await searchParams).show === "all";
  const rows = await reviewsToCheck(!all);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold"><SealIcon size={30} /> Review checks</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Peer reviews, newest first. Open one and put your seal on each comment: <strong>endorse</strong> it when it&apos;s right
          (the reviewer earns 10 XP), or <strong>correct</strong> it when it&apos;s wrong, so neither student walks away with a misconception.
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        <Link href="/faculty/reviews" aria-current={!all ? "page" : undefined} className={`btn-sm rounded-full border-2 font-bold ${!all ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface"}`}>Not checked yet</Link>
        <Link href="/faculty/reviews?show=all" aria-current={all ? "page" : undefined} className={`btn-sm rounded-full border-2 font-bold ${all ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface"}`}>All reviews</Link>
      </div>
      {rows.length === 0 ? (
        <BitSays lines={[all ? "No peer reviews yet. They show up here as soon as students start reviewing." : "Every review has your seal. The Guild is in good hands!"]} pose={all ? "sleep" : "cheer"} size={64} />
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => {
            const done = r.sealed === r.comments;
            return (
              <li key={r.reviewId}>
                <Link href={`/quests/${r.refNo}`} className="panel flex flex-wrap items-center gap-x-4 gap-y-2 p-4 transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
                  <Crest id={r.reviewerId} name={r.reviewer} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm text-muted">{formatRef(r.refNo)}</p>
                    <p className="truncate font-bold">{r.title}</p>
                    <p className="text-sm text-muted">Reviewed by {r.reviewer} · {ago(r.createdAt)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${done ? "bg-gold-soft text-gold" : "bg-warn-soft text-warn"}`}>
                    {done ? "All sealed" : `${r.comments - r.sealed} of ${r.comments} to check`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
