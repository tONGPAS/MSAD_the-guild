"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, bossHits, challengeEntries, challenges } from "@/db/schema";
import { audit } from "@/lib/audit";
import { requireUser } from "@/modules/auth/session";
import { notify } from "@/modules/notifications/service";
import { awardXp } from "@/modules/progression/service";
import { checkReview, readPayload, type ReviewFormState } from "@/modules/reviews/rubric";
import { bossState, defeatBoss, getChallenge, isActive } from "./service";
import { BOSS, CHALLENGE_LIMITS as L, parseBugs, type Bug } from "./templates";

export type ChallengeFormState = { error?: string };

const base = z.object({
  title: z.string().trim().min(3, "Give the challenge a title.").max(80),
  description: z.string().trim().min(10, "Describe the challenge in a sentence or two.").max(1000),
  xpReward: z.coerce.number().int().min(5, "The reward must be at least 5 XP.").max(L.maxXp, `Keep the reward at ${L.maxXp} XP or less so XP stays fair.`),
  days: z.coerce.number().int().min(1, "Run it for at least 1 day.").max(L.maxDays, `Run it for ${L.maxDays} days at most.`),
  language: z.enum(["c", "cpp"]).default("c"),
});
const schema = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("GOAL"),
    scope: z.enum(["PERSONAL", "GUILD"]),
    metric: z.enum(["REVIEWS", "PRAISE", "DEEP_REVIEWS", "FAST_RESOLVES", "HELPFUL", "COINS"], { message: "Pick what the goal counts." }),
    target: z.coerce.number().int().min(1, "The target must be at least 1.").max(L.maxTarget, `Keep the target at ${L.maxTarget} or less.`),
  }),
  base.extend({ kind: z.literal("CODING") }),
  base.extend({
    kind: z.literal("REVIEW"),
    code: z.string().min(10, "Paste the code students will review.").max(10000),
    context: z.string().trim().max(500).optional(),
  }),
  base.extend({
    kind: z.literal("BOSS"),
    code: z.string().min(10, "Paste the boss's code with the bugs planted in it.").max(10000),
    context: z.string().trim().max(500).optional(),
    bugs: z.string().min(1, "List at least one planted bug."),
  }),
]);


//CR-02: a Guild Master publishes a challenge, usually starting from a template
export async function createChallenge(_: ChallengeFormState, form: FormData): Promise<ChallengeFormState> {
  const user = await requireUser({ role: "FACULTY" });
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  let bugs: Bug[] | null = null;
  if (d.kind === "BOSS") {
    const r = parseBugs(d.bugs, d.code.split("\n").length);
    if (typeof r === "string") return { error: r };
    bugs = r;
  }
  const now = new Date();
  const [ch] = await db.transaction(async (tx) => {
    const rows = await tx
      .insert(challenges)
      .values({
        kind: d.kind,
        scope: d.kind === "GOAL" ? d.scope : d.kind === "BOSS" ? "GUILD" : "PERSONAL",
        metric: d.kind === "GOAL" ? d.metric : null,
        target: d.kind === "GOAL" ? d.target : null,
        title: d.title,
        description: d.description,
        code: d.kind === "REVIEW" || d.kind === "BOSS" ? d.code : null,
        context: (d.kind === "REVIEW" || d.kind === "BOSS") && d.context ? d.context : null,
        bugs,
        language: d.language,
        xpReward: d.xpReward,
        startsAt: now,
        endsAt: new Date(now.getTime() + d.days * 86_400_000),
        templateKey: raw.templateKey ? raw.templateKey.slice(0, 40) : null,
        createdBy: user.id,
      })
      .returning({ id: challenges.id });
    await tx.insert(auditLogs).values({ userId: user.id, action: "CHALLENGE_CREATE", target: rows[0].id });
    return rows;
  });
  revalidatePath("/", "layout");
  redirect(`/faculty/challenges/${ch.id}?created=1`);
}

//Ending early keeps everything already earned; nobody loses XP
export async function endChallenge(id: string) {
  const user = await requireUser({ role: "FACULTY" });
  const ch = await getChallenge(id);
  if (!ch || !isActive(ch)) return;
  await db.transaction(async (tx) => {
    await tx.update(challenges).set({ endsAt: new Date() }).where(eq(challenges.id, id));
    await tx.insert(auditLogs).values({ userId: user.id, action: "CHALLENGE_END", target: id });
  });
  revalidatePath("/", "layout");
}

const REVIEW_CHALLENGE_WORDS = 30;

//A review challenge entry: same rubric as a real review, at least 30 words, once per student
export async function submitChallengeReview(id: string, _: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const user = await requireUser({ role: "STUDENT" });
  const ch = await getChallenge(id);
  if (!ch || ch.kind !== "REVIEW") return { error: "This challenge does not exist." };
  if (!isActive(ch)) return { error: "This challenge has ended." };
  const { missing, scores, comments } = checkReview(readPayload(form));
  if (missing.length) return { missing };
  const words = comments.map((c) => c.body).join(" ").split(/\s+/).filter(Boolean).length;
  if (words < REVIEW_CHALLENGE_WORDS) return { error: `Write at least ${REVIEW_CHALLENGE_WORDS} words in your comments (you have ${words}). Say why each problem matters.` };

  const ok = await db.transaction(async (tx) => {
    const rows = await tx
      .insert(challengeEntries)
      .values({ challengeId: id, userId: user.id, review: { ...scores, comments }, words, completedAt: new Date() })
      .onConflictDoNothing()
      .returning({ id: challengeEntries.id });
    if (rows.length === 0) return false;
    await awardXp(tx, user.id, "CHALLENGE", id, ch.xpReward);
    return true;
  });
  if (!ok) return { error: "You already took this challenge." };
  revalidatePath("/", "layout");
  redirect(`/challenges/${id}?done=1`);
}

export type StrikeState = { error?: string };

//CR-03 boss battle: name a line and say what is wrong there. The first student to find a
//planted bug lands the hit; a line with no bug is a miss, and each student has a few misses.
export async function strikeBoss(id: string, _: StrikeState, form: FormData): Promise<StrikeState> {
  const user = await requireUser({ role: "STUDENT" });
  const line = Number(form.get("line"));
  const body = String(form.get("body") ?? "").trim().slice(0, 500);
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < BOSS.minWords) return { error: `Explain the bug in at least ${BOSS.minWords} words, so a classmate could learn from your hit.` };

  const outcome = await db.transaction(async (tx) => {
    //Locking the boss row makes strikes take turns, so two students can't both claim the last bug
    const [ch] = await tx.select().from(challenges).where(eq(challenges.id, id)).for("update").limit(1);
    if (!ch || ch.kind !== "BOSS" || !ch.code || !ch.bugs) return { error: "This boss does not exist." };
    if (!isActive(ch)) return { error: "This battle is over." };
    const codeLines = ch.code.split("\n").length;
    if (!Number.isInteger(line) || line < 1 || line > codeLines) return { error: `Pick a line between 1 and ${codeLines}.` };
    const st = await bossState(ch, user.id, tx);
    if (st.defeated) return { error: "The Guild already defeated this boss." };
    if (st.myMisses >= BOSS.missesAllowed) return { error: `You've used all ${BOSS.missesAllowed} misses on this boss. Cheer your classmates on!` };

    const taken = new Set(st.found.map((f) => f.bug));
    const onLine = ch.bugs.map((b, i) => ({ b, i })).filter(({ b }) => b.lines.includes(line));
    const open = onLine.find(({ i }) => !taken.has(i));
    if (onLine.length > 0 && !open) {
      const by = st.found.find((f) => f.bug === onLine[0].i);
      return { redirect: `dup&by=${encodeURIComponent(by?.userId === user.id ? "you" : by?.name ?? "a classmate")}` };
    }
    await tx.insert(bossHits).values({ challengeId: id, userId: user.id, line, body, bug: open ? open.i : null });
    if (!open) return { redirect: "miss" };
    if (st.found.length + 1 >= ch.bugs.length) {
      await defeatBoss(tx, ch);
      return { redirect: "win" };
    }
    return { redirect: `hit&bug=${open.i}` };
  });
  if ("error" in outcome) return { error: outcome.error };
  revalidatePath("/", "layout");
  redirect(`/challenges/${id}?strike=${outcome.redirect}`);
}

export type RevokeState = { error?: string; done?: boolean };

const REVOKE_REASON_MIN = 10;

//The Guild Master takes back a hit whose explanation doesn't hold up. The bug goes back into play
//(the boss heals 1 HP) and the strike stays on record as a miss, so a guess still costs a miss.
//Only while the battle is running: once a boss is defeated its loot is already paid.
export async function revokeBossHit(id: string, bug: number, _: RevokeState, form: FormData): Promise<RevokeState> {
  const user = await requireUser({ role: "FACULTY" });
  const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
  if (reason.length < REVOKE_REASON_MIN) return { error: `Say why (at least ${REVOKE_REASON_MIN} characters), so the student knows what was missing.` };

  const result = await db.transaction(async (tx): Promise<RevokeState> => {
    const [ch] = await tx.select().from(challenges).where(eq(challenges.id, id)).for("update").limit(1);
    if (!ch || ch.kind !== "BOSS" || !ch.bugs) return { error: "This boss does not exist." };
    if (!isActive(ch)) return { error: "This battle is over, so its hits are final." };
    const st = await bossState(ch, null, tx);
    if (st.defeated) return { error: "This boss is already defeated and its loot is paid, so its hits are final." };
    const [hit] = await tx
      .update(bossHits)
      .set({ bug: null })
      .where(and(eq(bossHits.challengeId, id), eq(bossHits.bug, bug)))
      .returning({ userId: bossHits.userId, line: bossHits.line });
    if (!hit) return { error: "That bug isn't found yet, or another Guild Master already revoked the hit." };
    await notify(tx, hit.userId, `The Guild Master revoked your hit on line ${hit.line} of ${ch.title}, so the bug is back in play: ${reason}`);
    await audit(tx, user.id, "BOSS_HIT_REVOKED", `challenge:${id} bug:${bug} line:${hit.line} user:${hit.userId}`);
    return { done: true };
  });
  revalidatePath(`/faculty/challenges/${id}`);
  revalidatePath(`/challenges/${id}`);
  revalidatePath("/challenges");
  return result;
}
