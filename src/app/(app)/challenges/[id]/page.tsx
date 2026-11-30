import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { challengeEntries, quests, users } from "@/db/schema";
import { requireUser } from "@/modules/auth/session";
import { bossState, challengeViews } from "@/modules/challenges/service";
import { submitChallengeReview } from "@/modules/challenges/actions";
import { BOSS, KIND_LABEL, METRICS } from "@/modules/challenges/templates";
import { BossHp, BossSprite } from "@/components/boss";
import { AutoRefresh } from "@/components/auto-refresh";
import { StrikeForm } from "@/components/strike-form";
import { formatRef } from "@/lib/rules";
import { CodeView } from "@/components/code-view";
import { QuestBrief } from "@/components/quest-brief";
import { ReviewForm } from "@/components/review-form";
import { ProgressBar, timeLeft } from "@/components/challenge-card";
import { Bit } from "@/components/bit";
import { Crest } from "@/components/crest";
import { ScorePips } from "@/components/comment-icon";

export const metadata: Metadata = { title: "Challenge" };

export default async function ChallengePage({ params, searchParams }: PageProps<"/challenges/[id]">) {
  const user = await requireUser({ role: "STUDENT" });
  const { id } = await params;
  const c = (await challengeViews(user.id, { includeEnded: true })).find((x) => x.id === id);
  if (!c || c.state === "upcoming") notFound();
  const sp = await searchParams;
  const done = !!c.entry?.completedAt || (c.scope === "GUILD" && c.kind === "GOAL" && !!c.rewardedAt && c.mine > 0);
  const active = c.state === "active";
  const boss = c.kind === "BOSS" ? await bossState(c, user.id) : null;
  const strike = typeof sp.strike === "string" ? sp.strike : null;

  //Review challenges: after you submit (or once it ends) you can read how classmates reviewed the same code
  const showOthers = c.kind === "REVIEW" && (!!c.entry || !active);
  const others = showOthers
    ? await db
        .select({ id: challengeEntries.id, userId: users.id, name: users.name, review: challengeEntries.review, words: challengeEntries.words })
        .from(challengeEntries)
        .innerJoin(users, eq(users.id, challengeEntries.userId))
        .where(and(eq(challengeEntries.challengeId, c.id), isNotNull(challengeEntries.review)))
        .orderBy(challengeEntries.createdAt)
    : [];
  const [answer] = c.kind === "CODING" && c.entry?.questId
    ? await db.select({ refNo: quests.refNo, status: quests.status }).from(quests).where(eq(quests.id, c.entry.questId))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/challenges" className="text-sm text-muted underline">Challenges</Link>
        <p className="font-pixel mt-2 text-sm text-muted">{(c.scope === "GUILD" && c.kind === "GOAL" ? "Guild goal" : KIND_LABEL[c.kind]).toUpperCase()} · {active ? timeLeft(c.msLeft).toUpperCase() : "ENDED"} · +{c.xpReward} XP</p>
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-1 max-w-2xl">{c.description}</p>
      </div>

      {boss && c.code && (
        <>
          {strike && (
            <p role="status" className={`panel anim-pop p-4 font-bold ${strike === "miss" ? "border-warn/50 text-warn" : strike === "dup" ? "text-muted" : "border-gold text-gold"}`}>
              {strike === "hit" && <>Critical hit! You found a planted bug and took a chunk of the boss&apos;s HP.</>}
              {strike === "win" && <>Final blow! The boss is defeated. Loot goes to everyone who landed a hit.</>}
              {strike === "miss" && <>Miss! There&apos;s no planted bug on that line. Look again.</>}
              {strike === "dup" && <>Too late! {typeof sp.by === "string" ? sp.by : "A classmate"} already found the bug on that line. Hunt for another.</>}
            </p>
          )}
          {active && !boss.defeated && <AutoRefresh every={10_000} />}
          <section className="panel flex flex-wrap items-center gap-5 p-4" style={boss.defeated ? { backgroundImage: "radial-gradient(circle at 10% 50%, var(--gold-soft), transparent 60%)" } : undefined}>
            <BossSprite size={112} mood={boss.defeated ? "defeated" : strike === "hit" ? "hit" : "idle"} name={c.title} />
            <div className="min-w-56 flex-1 space-y-2">
              <BossHp total={boss.total} found={boss.found.length} />
              <p className="text-sm text-muted">
                {boss.defeated
                  ? boss.myHits > 0 ? `Victory! You landed ${boss.myHits} hit${boss.myHits === 1 ? "" : "s"} and earned the loot.` : "The Guild won this one. Land a hit on the next boss to share the loot."
                  : `Your hits: ${boss.myHits} · Misses left: ${Math.max(0, BOSS.missesAllowed - boss.myMisses)} · Everyone who lands a hit gets +${c.xpReward} XP when the boss falls.`}
              </p>
            </div>
          </section>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="min-w-0 space-y-4">
              <QuestBrief context={c.context} notes={null} by="the Guild Master" />
              <div data-pick-lines><CodeView link={null} prTitle={null} prSize={null} snippet={c.code} image={null} language={c.language} /></div>
            </div>
            <div className="space-y-4">
              {active && !boss.defeated && boss.myMisses < BOSS.missesAllowed ? (
                <StrikeForm id={c.id} lines={c.code.split("\n").length} missesLeft={BOSS.missesAllowed - boss.myMisses} />
              ) : (
                <p className="panel p-4 text-muted">
                  {boss.defeated ? "This boss is defeated." : !active ? "The battle is over. The boss escaped with its last bugs." : "You've used all your misses. Cheer your classmates on!"}
                </p>
              )}
              <section aria-labelledby="found-h" className="panel p-4">
                <h2 id="found-h" className="mb-2 font-bold">Bugs found ({boss.found.length}/{boss.total})</h2>
                <ul className="space-y-3">
                  {boss.found.map((f) => (
                    <li key={f.bug} className="min-w-0 border-l-4 border-gold pl-3">
                      <p className="text-sm font-bold">{f.label}</p>
                      <p className="text-sm text-muted">Line {f.line} · found by {f.userId === user.id ? "you" : f.name}</p>
                    </li>
                  ))}
                  {!active && !boss.defeated
                    ? (c.bugs ?? []).filter((_, i) => !boss.found.some((f) => f.bug === i)).map((b, i) => (
                        <li key={`left-${i}`} className="min-w-0 border-l-4 border-danger/50 pl-3"><p className="text-sm font-bold">{b.label}</p><p className="text-sm text-muted">Line {b.lines.join(", ")} · nobody found it</p></li>
                      ))
                    : Array.from({ length: boss.total - boss.found.length }, (_, i) => (
                        <li key={`hidden-${i}`} className="border-l-4 border-line pl-3 text-sm text-muted">A hidden bug, still out there</li>
                      ))}
                </ul>
              </section>
            </div>
          </div>
        </>
      )}

      {(done || sp.done) && c.kind !== "BOSS" && (
        <section role="status" className="panel anim-pop flex items-center gap-4 border-gold p-4" style={{ backgroundImage: "radial-gradient(circle at 0% 0%, var(--gold-soft), transparent 60%)" }}>
          <Bit pose="cheer" size={72} />
          <div>
            <p className="font-display text-xl font-bold">Challenge complete!</p>
            <p className="font-pixel text-xl text-gold">+{c.xpReward} XP</p>
          </div>
        </section>
      )}

      {c.kind === "GOAL" && c.metric && c.target && (
        <section className="panel space-y-2 p-4">
          <div className="flex justify-between">
            <span className="font-bold">{METRICS[c.metric].label}{c.scope === "GUILD" ? ", whole Guild" : ""}</span>
            <span className="font-pixel text-lg">{Math.min(c.scope === "GUILD" ? c.guildTotal : c.mine, c.target)}/{c.target}</span>
          </div>
          <ProgressBar value={c.scope === "GUILD" ? c.guildTotal : c.mine} max={c.target} gold={done} />
          <p className="text-sm text-muted">
            {c.scope === "GUILD"
              ? `You've added ${c.mine}. Everyone who adds at least one shares the reward when the Guild reaches ${c.target}.`
              : "This fills in by itself as you use the Guild. Nothing to submit."}
          </p>
        </section>
      )}

      {c.kind === "CODING" && (
        <section className="panel space-y-3 p-4">
          {answer ? (
            <p>
              Your answer is <Link href={`/quests/${answer.refNo}`} className="font-bold text-brand underline">{formatRef(answer.refNo)}</Link>.{" "}
              {c.entry?.completedAt ? "A classmate reviewed it, so the challenge is complete." : "The reward arrives when a classmate finishes reviewing it."}
            </p>
          ) : active ? (
            <>
              <p>Write your solution, then submit it as a quest. A classmate reviews it like any other quest, and you earn the reward once their review is in.</p>
              <Link href={`/quests/new?challenge=${c.id}`} className="btn-gold inline-block">Submit your solution</Link>
            </>
          ) : (
            <p className="text-muted">This challenge has ended.</p>
          )}
        </section>
      )}

      {c.kind === "REVIEW" && c.code && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 space-y-4">
            <QuestBrief context={c.context} notes={null} by="the Guild Masters" />
            <CodeView link={null} prTitle={null} prSize={null} snippet={c.code} image={null} language={c.language} />
          </div>
          {active && !c.entry ? (
            <ReviewForm submit={submitChallengeReview.bind(null, c.id)} draftKey={`challenge-${c.id}`} />
          ) : (
            <p className="panel h-fit p-4 text-muted">{c.entry ? "You reviewed this code. See how your classmates reviewed it below." : "This challenge has ended."}</p>
          )}
        </div>
      )}

      {showOthers && others.length > 0 && (
        <section aria-labelledby="others-h">
          <h2 id="others-h" className="mb-3 text-xl font-bold">How the Guild reviewed it</h2>
          <ul className="grid gap-3">
            {others.map((o) => (
              <li key={o.id} className="panel min-w-0 space-y-2 p-4">
                <div className="flex items-center gap-2">
                  <Crest id={o.userId} name={o.name} size={30} />
                  <span className="font-bold">{o.userId === user.id ? "You" : o.name}</span>
                  <span className="ml-auto text-sm text-muted">{o.words} words</span>
                </div>
                {o.review && (
                  <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {(["readability", "correctness", "structure"] as const).map((k) => (
                      <div key={k} className="flex items-center gap-2"><dt className="capitalize text-muted">{k}</dt><dd><ScorePips value={o.review![k]} /></dd></div>
                    ))}
                  </dl>
                )}
                <ul className="space-y-1.5">
                  {o.review?.comments.map((cm, i) => (
                    <li key={i} className="min-w-0 break-words"><span className={`mr-1.5 text-sm font-bold ${cm.kind === "ISSUE" ? "text-warn" : "text-ok"}`}>{cm.kind === "ISSUE" ? "Issue" : "Praise"}</span>{cm.body}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
