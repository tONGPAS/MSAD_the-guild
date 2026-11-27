import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/auth/session";
import { myAssignments, myQuests } from "@/modules/quests/service";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { userBadges, users } from "@/db/schema";
import { submissionsPaidToday } from "@/modules/progression/service";
import { AdventurerCard } from "@/components/adventurer-card";
import { QuestRows } from "@/components/quest-rows";
import { BitSays } from "@/components/bit-says";
import { BIT } from "@/lib/bit-lines";
import { challengeViews } from "@/modules/challenges/service";
import { guildGrowth } from "@/modules/progression/titles";
import { ChallengeCard } from "@/components/challenge-card";
import { GuildGrowth } from "@/components/guild-growth";
import { recentCommendation } from "@/modules/commend/service";
import { SealIcon } from "@/components/seal-view";

export const metadata: Metadata = { title: "My quests" };

//SC-04, FR-16, FR-17
export default async function QuestsPage() {
  const user = await requireUser({ role: "STUDENT" });
  const [mine, assigned, paidToday, [me], [badges], views, growth, recentCommend] = await Promise.all([
    myQuests(user.id),
    myAssignments(user.id),
    submissionsPaidToday(db, user.id),
    db.select({ streak: users.streak }).from(users).where(eq(users.id, user.id)),
    db.select({ n: count() }).from(userBadges).where(eq(userBadges.userId, user.id)),
    challengeViews(user.id),
    guildGrowth(),
    recentCommendation(user.id),
  ]);
  //Unfinished challenges first; a finished one is still worth seeing until it ends
  const live = views.filter((c) => c.state === "active").sort((a, b) => Number(!!a.entry?.completedAt) - Number(!!b.entry?.completedAt));
  const open = assigned.filter((q) => q.status === "IN_REVIEW");
  const done = assigned.filter((q) => q.status !== "IN_REVIEW");

  return (
    <div className="space-y-10">
      <h1 className="sr-only">My quests</h1>
      <div data-tour="card">
      <AdventurerCard
        id={user.id} name={user.name} xp={user.xpTotal} streak={me?.streak ?? 0}
        badges={badges?.n ?? 0} paidToday={paidToday} toReview={open.length}
      />
      </div>
      {recentCommend && (
        <Link href={`/guild/${user.id}`} className="panel anim-pop flex items-center gap-4 border-gold p-4" style={{ backgroundImage: "radial-gradient(circle at 0% 50%, var(--gold-soft), transparent 70%)" }}>
          <SealIcon size={44} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gold">The Guild Master commended you</p>
            <p className="font-display text-lg font-bold">“{recentCommend.reason}”</p>
          </div>
          <span className="font-pixel ml-auto text-2xl text-gold">+{recentCommend.xp} XP</span>
        </Link>
      )}
      <BitSays lines={[...BIT.studentTips]} pose="idle" size={72} />
      <section aria-labelledby="guild-h" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="guild-h" className="text-2xl font-bold">The Guild</h2>
          <Link href="/challenges" className="text-sm font-bold text-brand underline">All challenges</Link>
        </div>
        <GuildGrowth g={growth} compact noBit />
        {live.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">{live.slice(0, 2).map((c) => <ChallengeCard key={c.id} c={c} href={`/challenges/${c.id}`} />)}</div>
        )}
      </section>
      <section aria-labelledby="todo" data-tour="todo">
        <h2 id="todo" className="mb-1 text-2xl font-bold">Waiting for your review</h2>
        <p className="mb-4 text-muted">Quests the Guild assigned to you. Your classmates are waiting on these. {!user.trainingDone && <Link href="/training" className="font-bold text-brand underline">Practice first in the Training Grounds.</Link>}</p>
        <QuestRows rows={open} href={(r) => `/quests/${r.refNo}/review`} empty={<BitSays lines={[...BIT.noReviews]} pose="sleep" size={64} />} />
      </section>

      <section aria-labelledby="mine">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="mine" className="text-2xl font-bold">Your quests</h2>
            <p className="text-muted">Code you submitted for feedback.</p>
          </div>
          <Link href="/quests/new" data-tour="submit" className="btn-primary">Submit a quest</Link>
        </div>
        <QuestRows rows={mine} empty={<BitSays lines={[...BIT.noQuests]} pose="cheer" size={64} />} />
      </section>

      {done.length > 0 && (
        <section aria-labelledby="done">
          <h2 id="done" className="mb-4 text-2xl font-bold">Reviews you have done</h2>
          <QuestRows rows={done} empty="" />
        </section>
      )}
    </div>
  );
}
