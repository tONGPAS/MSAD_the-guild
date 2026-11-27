//Data model from SRS v1.0 Section 7 (entities, data dictionary, ERD)
import { relations, sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["STUDENT", "FACULTY"]);
export const userStatusEnum = pgEnum("user_status", ["ACTIVE", "INACTIVE"]);
export const difficultyEnum = pgEnum("difficulty", ["EASY", "MEDIUM", "HARD"]);
//Pilot scope: the batch writes C and C++, and everyone can read both, so no reviewer matching is needed
export const languageEnum = pgEnum("code_language", ["c", "cpp"]);
export const questStatusEnum = pgEnum("quest_status", ["PENDING", "IN_REVIEW", "COMPLETED", "RESOLVED"]);
export const commentKindEnum = pgEnum("comment_kind", ["ISSUE", "PRAISE", "REPLY"]);
//CR-03 Guild Master's Seal: faculty confirm a peer comment or correct a wrong one
export const commentSealEnum = pgEnum("comment_seal", ["ENDORSED", "CORRECTED"]);
export const mentorStatusEnum = pgEnum("mentor_status", ["PENDING", "IN_PROGRESS", "RESOLVED"]);
export const rankEnum = pgEnum("rank", ["APPRENTICE", "JOURNEYMAN", "ADEPT", "EXPERT", "MASTER"]);

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: varchar("password_hash", { length: 100 }).notNull(),
    role: roleEnum("role").notNull(),
    status: userStatusEnum("status").notNull().default("ACTIVE"),
    xpTotal: integer("xp_total").notNull().default(0),
    rank: rankEnum("rank").notNull().default("APPRENTICE"),
    streak: integer("streak").notNull().default(0),
    consentAt: ts("consent_at"),
    failedLogins: integer("failed_logins").notNull().default(0),
    lockedUntil: ts("locked_until"),
    lastAssignedAt: ts("last_assigned_at"),
    //Monday (Manila) of the last week the streak was evaluated, so the weekly step runs once per week (NFR-09)
    streakWeek: date("streak_week"),
    //First-run tutorial (FR-46): guided tour and the Training Grounds practice review
    tourDoneAt: ts("tour_done_at"),
    trainingDoneAt: ts("training_done_at"),
  //Best findings per Training Grounds level, e.g. {"1":1,"2":2}; set when a level is submitted
  trainingProgress: jsonb("training_progress").$type<Record<string, number>>().notNull().default({}),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("users_pool_idx").on(t.role, t.status, t.lastAssignedAt)],
);

//Server-side sessions so deactivation (FR-05) and idle timeout (FR-06) can end them
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 32 }).notNull().unique(),
    email: varchar("email", { length: 254 }).notNull(),
    role: roleEnum("role").notNull().default("STUDENT"),
    issuedBy: uuid("issued_by").notNull().references(() => users.id),
    expiresAt: ts("expires_at").notNull(),
    usedAt: ts("used_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("invitations_email_idx").on(t.email)],
);

export const quests = pgTable(
  "quests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    refNo: serial("ref_no").notNull().unique(),
    title: varchar("title", { length: 120 }).notNull(),
    link: varchar("link", { length: 300 }),
    snippet: varchar("snippet", { length: 10000 }),
    //What the code should do (required for new quests) and optional asks for the reviewer
    context: varchar("context", { length: 500 }),
    notes: varchar("notes", { length: 1000 }),
    difficulty: difficultyEnum("difficulty").notNull(),
    language: languageEnum("language").notNull().default("c"),
    //Set when the quest answers a coding challenge (CR-02)
    challengeId: uuid("challenge_id").references((): AnyPgColumn => challenges.id, { onDelete: "set null" }),
    status: questStatusEnum("status").notNull().default("PENDING"),
    prTitle: varchar("pr_title", { length: 300 }),
    prSize: integer("pr_size"),
    attachmentRef: varchar("attachment_ref", { length: 300 }),
    submitterId: uuid("submitter_id").notNull().references(() => users.id),
    reviewerId: uuid("reviewer_id").references(() => users.id),
    createdAt: ts("created_at").notNull().defaultNow(),
    assignedAt: ts("assigned_at"),
    completedAt: ts("completed_at"),
    resolvedAt: ts("resolved_at"),
  },
  (t) => [
    index("quests_submitter_idx").on(t.submitterId),
    index("quests_reviewer_idx").on(t.reviewerId, t.status),
    index("quests_status_idx").on(t.status, t.assignedAt),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
    reviewerId: uuid("reviewer_id").notNull().references(() => users.id),
    readability: smallint("readability").notNull(),
    correctness: smallint("correctness").notNull(),
    structure: smallint("structure").notNull(),
    helpful: boolean("helpful"),
    isMentor: boolean("is_mentor").notNull().default(false),
    //The one comment the submitter thanked with a coin (CR-02); one coin per review
    coinCommentId: uuid("coin_comment_id"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("reviews_quest_idx").on(t.questId)],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id").notNull().references(() => reviews.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").notNull().references(() => users.id),
    kind: commentKindEnum("kind").notNull(),
    body: varchar("body", { length: 2000 }).notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
    seal: commentSealEnum("seal"),
    sealNote: varchar("seal_note", { length: 1000 }),
    sealedBy: uuid("sealed_by").references(() => users.id),
    sealedAt: ts("sealed_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("comments_review_idx").on(t.reviewId)],
);

export const mentorRequests = pgTable(
  "mentor_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
    reason: varchar("reason", { length: 500 }).notNull(),
    status: mentorStatusEnum("status").notNull().default("PENDING"),
    handledBy: uuid("handled_by").references(() => users.id),
    createdAt: ts("created_at").notNull().defaultNow(),
    resolvedAt: ts("resolved_at"),
  },
  (t) => [
    index("mentor_status_idx").on(t.status, t.createdAt),
    //At most one open request per quest; resolved ones stay as history
    uniqueIndex("mentor_open_idx").on(t.questId).where(sql`status <> 'RESOLVED'`),
  ],
);

export const reassignReasonEnum = pgEnum("reassign_reason", ["OVERDUE", "CLAIMED"]);

//Every time a review is taken away from its reviewer (FR-15, FR-34). A row here is
//what counts as a missed review for streaks (FR-29) and shows in the quest history.
export const reassignments = pgTable(
  "reassignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
    fromReviewer: uuid("from_reviewer").notNull().references(() => users.id),
    toReviewer: uuid("to_reviewer").notNull().references(() => users.id),
    reason: reassignReasonEnum("reason").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("reassign_quest_idx").on(t.questId), index("reassign_from_idx").on(t.fromReviewer, t.createdAt)],
);

export const statusLogs = pgTable(
  "status_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questId: uuid("quest_id").notNull().references(() => quests.id, { onDelete: "cascade" }),
    fromStatus: questStatusEnum("from_status"),
    toStatus: questStatusEnum("to_status").notNull(),
    changedBy: uuid("changed_by").references(() => users.id),
    changedAt: ts("changed_at").notNull().defaultNow(),
  },
  (t) => [index("status_logs_quest_idx").on(t.questId)],
);

//refId + unique index stops the same action from paying XP twice
export const xpEvents = pgTable(
  "xp_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    action: varchar("action", { length: 40 }).notNull(),
    points: integer("points").notNull(),
    refId: uuid("ref_id").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("xp_once_idx").on(t.userId, t.action, t.refId)],
);

//CR-02 Guild challenges. GOAL counts things students already do in a time window;
//CODING is answered with a quest that a classmate reviews; REVIEW is code everyone reviews.
//BOSS (CR-03): planted bugs the whole Guild hunts down together; each one found takes a bite of its HP
export const challengeKindEnum = pgEnum("challenge_kind", ["GOAL", "CODING", "REVIEW", "BOSS"]);
export const challengeScopeEnum = pgEnum("challenge_scope", ["PERSONAL", "GUILD"]);
export const challengeMetricEnum = pgEnum("challenge_metric", ["REVIEWS", "PRAISE", "DEEP_REVIEWS", "FAST_RESOLVES", "HELPFUL", "COINS"]);

export const challenges = pgTable(
  "challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: challengeKindEnum("kind").notNull(),
    scope: challengeScopeEnum("scope").notNull().default("PERSONAL"),
    metric: challengeMetricEnum("metric"),
    target: smallint("target"),
    title: varchar("title", { length: 80 }).notNull(),
    description: varchar("description", { length: 1000 }).notNull(),
    code: varchar("code", { length: 10000 }),
    context: varchar("context", { length: 500 }),
    language: languageEnum("language").notNull().default("c"),
    xpReward: smallint("xp_reward").notNull(),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at").notNull(),
    templateKey: varchar("template_key", { length: 40 }),
    createdBy: uuid("created_by").notNull().references(() => users.id),
    createdAt: ts("created_at").notNull().defaultNow(),
    //Guild goals pay every contributor once, when the shared target is reached
    rewardedAt: ts("rewarded_at"),
    //Boss battles: the planted bugs, each with the line numbers that count as finding it
    bugs: jsonb("bugs").$type<{ lines: number[]; label: string }[]>(),
  },
  (t) => [index("challenges_window_idx").on(t.endsAt, t.startsAt)],
);

//One row per student per challenge: a goal they finished, a coding answer, or a review entry
export const challengeEntries = pgTable(
  "challenge_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    challengeId: uuid("challenge_id").notNull().references(() => challenges.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id),
    questId: uuid("quest_id").references(() => quests.id, { onDelete: "set null" }),
    review: jsonb("review").$type<{ readability: number; correctness: number; structure: number; comments: { kind: "ISSUE" | "PRAISE"; body: string }[] }>(),
    words: integer("words"),
    completedAt: ts("completed_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("challenge_entry_once_idx").on(t.challengeId, t.userId)],
);

//One strike at a boss. bug is the index of the planted bug it found, or null for a miss.
//The partial unique index means only the first student to find each bug gets the hit.
export const bossHits = pgTable(
  "boss_hits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    challengeId: uuid("challenge_id").notNull().references(() => challenges.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id),
    line: smallint("line").notNull(),
    body: varchar("body", { length: 500 }).notNull(),
    bug: smallint("bug"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("boss_hits_challenge_idx").on(t.challengeId, t.userId),
    uniqueIndex("boss_bug_once_idx").on(t.challengeId, t.bug).where(sql`bug is not null`),
  ],
);

//CR-03: a Guild Master recognises a student with bonus XP and a reason everyone can read
export const commendations = pgTable(
  "commendations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    givenBy: uuid("given_by").notNull().references(() => users.id),
    reason: varchar("reason", { length: 200 }).notNull(),
    xp: smallint("xp").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("commendations_user_idx").on(t.userId, t.createdAt)],
);

export const userBadges = pgTable(
  "user_badges",
  {
    userId: uuid("user_id").notNull().references(() => users.id),
    badgeCode: varchar("badge_code", { length: 40 }).notNull(),
    awardedAt: ts("awarded_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeCode] })],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    message: varchar("message", { length: 300 }).notNull(),
    relatedQuestId: uuid("related_quest_id").references(() => quests.id, { onDelete: "set null" }),
    readAt: ts("read_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.readAt)],
);

//Append-only (SR-05): the app never updates or deletes rows here
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id),
    action: varchar("action", { length: 40 }).notNull(),
    target: text("target"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const usersRelations = relations(users, ({ many }) => ({
  questsSubmitted: many(quests, { relationName: "submitter" }),
  questsReviewing: many(quests, { relationName: "reviewer" }),
  reassignedFrom: many(reassignments, { relationName: "reassignedFrom" }),
  reassignedTo: many(reassignments, { relationName: "reassignedTo" }),
}));

export const questsRelations = relations(quests, ({ one, many }) => ({
  submitter: one(users, { fields: [quests.submitterId], references: [users.id], relationName: "submitter" }),
  reviewer: one(users, { fields: [quests.reviewerId], references: [users.id], relationName: "reviewer" }),
  reviews: many(reviews),
  statusLogs: many(statusLogs),
  mentorRequests: many(mentorRequests),
  reassignments: many(reassignments),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  quest: one(quests, { fields: [reviews.questId], references: [quests.id] }),
  reviewer: one(users, { fields: [reviews.reviewerId], references: [users.id] }),
  comments: many(comments),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  review: one(reviews, { fields: [comments.reviewId], references: [reviews.id] }),
  author: one(users, { fields: [comments.authorId], references: [users.id] }),
}));

export const mentorRequestsRelations = relations(mentorRequests, ({ one }) => ({
  quest: one(quests, { fields: [mentorRequests.questId], references: [quests.id] }),
  handler: one(users, { fields: [mentorRequests.handledBy], references: [users.id] }),
}));

export const reassignmentsRelations = relations(reassignments, ({ one }) => ({
  quest: one(quests, { fields: [reassignments.questId], references: [quests.id] }),
  from: one(users, { fields: [reassignments.fromReviewer], references: [users.id], relationName: "reassignedFrom" }),
  to: one(users, { fields: [reassignments.toReviewer], references: [users.id], relationName: "reassignedTo" }),
}));

export const statusLogsRelations = relations(statusLogs, ({ one }) => ({
  quest: one(quests, { fields: [statusLogs.questId], references: [quests.id] }),
  changer: one(users, { fields: [statusLogs.changedBy], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Quest = typeof quests.$inferSelect;
export type QuestStatus = (typeof questStatusEnum.enumValues)[number];
export type Role = (typeof roleEnum.enumValues)[number];
export type MentorStatus = (typeof mentorStatusEnum.enumValues)[number];
