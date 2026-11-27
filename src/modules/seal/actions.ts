"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { comments, quests, reviews } from "@/db/schema";
import { audit } from "@/lib/audit";
import { formatRef, XP } from "@/lib/rules";
import { requireUser } from "@/modules/auth/session";
import { notify } from "@/modules/notifications/service";
import { awardXp } from "@/modules/progression/service";

export type SealState = { error?: string; done?: boolean };

const NOTE_MIN = 10;
const NOTE_MAX = 1000;

//CR-03 Guild Master's Seal: faculty endorse a correct peer comment or correct a wrong one.
//A seal is final, so the XP for an endorsement can never be paid, taken back and paid again.
export async function sealComment(questId: string, commentId: string, _: SealState, form: FormData): Promise<SealState> {
  const user = await requireUser({ role: "FACULTY" });
  const kind = form.get("kind") === "CORRECTED" ? "CORRECTED" : "ENDORSED";
  const note = String(form.get("note") ?? "").trim();
  if (kind === "CORRECTED" && note.length < NOTE_MIN) return { error: `Write the correction (at least ${NOTE_MIN} characters) so the student knows what is right.` };
  if (note.length > NOTE_MAX) return { error: `Keep the note under ${NOTE_MAX} characters.` };

  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ authorId: comments.authorId, submitterId: quests.submitterId, refNo: quests.refNo })
      .from(comments)
      .innerJoin(reviews, eq(reviews.id, comments.reviewId))
      .innerJoin(quests, eq(quests.id, reviews.questId))
      .where(and(eq(comments.id, commentId), eq(quests.id, questId), inArray(comments.kind, ["ISSUE", "PRAISE"]), eq(reviews.isMentor, false)))
      .limit(1);
    if (!row) return { error: "This comment cannot be sealed." };
    const sealed = await tx
      .update(comments)
      .set({ seal: kind, sealNote: note || null, sealedBy: user.id, sealedAt: new Date() })
      .where(and(eq(comments.id, commentId), isNull(comments.seal)))
      .returning({ id: comments.id });
    if (sealed.length === 0) return { error: "Another Guild Master already sealed this comment." };
    const ref = formatRef(row.refNo);
    if (kind === "ENDORSED") {
      await awardXp(tx, row.authorId, "SEAL_ENDORSED", commentId);
      await notify(tx, row.authorId, `The Guild Master endorsed your comment on ${ref} (+${XP.SEAL_ENDORSED} XP).`, questId);
    } else {
      await notify(tx, row.authorId, `The Guild Master added a correction to your comment on ${ref}. Have a look, it helps for next time.`, questId);
      await notify(tx, row.submitterId, `The Guild Master corrected a comment in the review of ${ref}.`, questId);
    }
    await audit(tx, user.id, "SEAL", `comment:${commentId} ${kind}`);
    return { done: true };
  });
  revalidatePath(`/quests/${(await questRef(questId)) ?? ""}`);
  revalidatePath("/faculty/reviews");
  return result;
}

async function questRef(questId: string) {
  const [q] = await db.select({ refNo: quests.refNo }).from(quests).where(eq(quests.id, questId)).limit(1);
  return q?.refNo;
}
