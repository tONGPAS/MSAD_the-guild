"use server";

import { and, count, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { commendations, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { COMMEND_XP, COMMENDS_PER_GM_PER_DAY, manilaDayStart } from "@/lib/rules";
import { requireUser } from "@/modules/auth/session";
import { notify } from "@/modules/notifications/service";
import { awardXp } from "@/modules/progression/service";

export type CommendState = { error?: string; done?: boolean };

//CR-03: a Guild Master recognises a student. Fixed XP sizes, one per student per day,
//a daily limit per Guild Master, and every commendation is logged.
export async function commendStudent(studentId: string, _: CommendState, form: FormData): Promise<CommendState> {
  const gm = await requireUser({ role: "FACULTY" });
  const reason = String(form.get("reason") ?? "").trim();
  const xp = Number(form.get("xp"));
  if (reason.length < 10) return { error: "Say what they did, in at least 10 characters. The student and the Guild will read it." };
  if (reason.length > 200) return { error: "Keep the reason to 200 characters." };
  if (!(COMMEND_XP as readonly number[]).includes(xp)) return { error: "Pick one of the XP amounts." };

  const result = await db.transaction(async (tx) => {
    const [s] = await tx.select({ id: users.id, role: users.role, status: users.status }).from(users).where(eq(users.id, studentId)).for("update").limit(1);
    if (!s || s.role !== "STUDENT" || s.status !== "ACTIVE") return { error: "Only active students can be commended." };
    const today = manilaDayStart();
    const [mine] = await tx.select({ n: count() }).from(commendations).where(and(eq(commendations.givenBy, gm.id), gte(commendations.createdAt, today)));
    if ((mine?.n ?? 0) >= COMMENDS_PER_GM_PER_DAY) return { error: `You've given ${COMMENDS_PER_GM_PER_DAY} commendations today, the daily limit. Save the next one for tomorrow.` };
    const [theirs] = await tx.select({ n: count() }).from(commendations).where(and(eq(commendations.userId, studentId), gte(commendations.createdAt, today)));
    if ((theirs?.n ?? 0) > 0) return { error: "This student was already commended today. One a day keeps it special." };

    const [row] = await tx.insert(commendations).values({ userId: studentId, givenBy: gm.id, reason, xp }).returning({ id: commendations.id });
    await awardXp(tx, studentId, "COMMENDATION", row.id, xp);
    await notify(tx, studentId, `The Guild Master commended you: “${reason.slice(0, 200)}” (+${xp} XP)`);
    await audit(tx, gm.id, "COMMENDATION", `user:${studentId} +${xp}`);
    return { done: true };
  });
  revalidatePath(`/guild/${studentId}`);
  return result;
}
