import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export type ReviewCheckRow = {
  reviewId: string;
  refNo: number;
  title: string;
  reviewer: string;
  reviewerId: string;
  createdAt: Date;
  comments: number;
  sealed: number;
};

//CR-03: peer reviews newest first, with how many of their comments a Guild Master has sealed.
//"open" keeps only reviews that still have an unsealed comment.
export async function reviewsToCheck(open: boolean, limit = 60): Promise<ReviewCheckRow[]> {
  const rows = (await db.execute(sql`
    select r.id as review_id, q.ref_no, q.title, u.name as reviewer, u.id as reviewer_id, r.created_at,
      count(c.id)::int as comments, count(c.seal)::int as sealed
    from reviews r
    join quests q on q.id = r.quest_id
    join users u on u.id = r.reviewer_id
    join comments c on c.review_id = r.id and c.kind <> 'REPLY'
    where not r.is_mentor
    group by r.id, q.ref_no, q.title, u.name, u.id, r.created_at
    having ${open ? sql`count(c.seal) < count(c.id)` : sql`true`}
    order by r.created_at desc
    limit ${limit}`)) as unknown as { review_id: string; ref_no: number; title: string; reviewer: string; reviewer_id: string; created_at: string | Date; comments: number; sealed: number }[];
  return rows.map((r) => ({
    reviewId: r.review_id,
    refNo: Number(r.ref_no),
    title: r.title,
    reviewer: r.reviewer,
    reviewerId: r.reviewer_id,
    createdAt: new Date(r.created_at),
    comments: Number(r.comments),
    sealed: Number(r.sealed),
  }));
}

export async function openReviewCount() {
  const [r] = (await db.execute(sql`
    select count(*)::int as n from reviews r
    where not r.is_mentor and exists (select 1 from comments c where c.review_id = r.id and c.kind <> 'REPLY' and c.seal is null)`)) as unknown as { n: number }[];
  return Number(r?.n ?? 0);
}
