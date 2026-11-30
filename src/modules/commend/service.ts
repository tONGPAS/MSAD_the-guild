import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { commendations, comments, users } from "@/db/schema";

export async function commendationsFor(userId: string, limit = 20) {
  return db
    .select({ id: commendations.id, reason: commendations.reason, xp: commendations.xp, at: commendations.createdAt, by: users.name })
    .from(commendations)
    .innerJoin(users, eq(users.id, commendations.givenBy))
    .where(eq(commendations.userId, userId))
    .orderBy(desc(commendations.createdAt))
    .limit(limit);
}

//Profile counts: how often the Guild Master endorsed this person's comments, and commended them
export async function guildMasterStats(userId: string) {
  const [[e], [c]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(comments).where(and(eq(comments.authorId, userId), eq(comments.seal, "ENDORSED"))),
    db.select({ n: sql<number>`count(*)::int` }).from(commendations).where(eq(commendations.userId, userId)),
  ]);
  return { endorsed: Number(e?.n ?? 0), commendations: Number(c?.n ?? 0) };
}

//A fresh commendation gets the spotlight on the student's home for three days
export async function recentCommendation(userId: string) {
  const [c] = await db
    .select({ reason: commendations.reason, xp: commendations.xp })
    .from(commendations)
    .where(and(eq(commendations.userId, userId), sql`${commendations.createdAt} > now() - interval '3 days'`))
    .orderBy(desc(commendations.createdAt))
    .limit(1);
  return c ?? null;
}
