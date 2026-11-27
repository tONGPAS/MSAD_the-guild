CREATE TYPE "public"."comment_seal" AS ENUM('ENDORSED', 'CORRECTED');--> statement-breakpoint
ALTER TYPE "public"."challenge_kind" ADD VALUE 'BOSS';--> statement-breakpoint
CREATE TABLE "boss_hits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenge_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"line" smallint NOT NULL,
	"body" varchar(500) NOT NULL,
	"bug" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"given_by" uuid NOT NULL,
	"reason" varchar(200) NOT NULL,
	"xp" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "bugs" jsonb;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "seal" "comment_seal";--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "seal_note" varchar(1000);--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "sealed_by" uuid;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "sealed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "boss_hits" ADD CONSTRAINT "boss_hits_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boss_hits" ADD CONSTRAINT "boss_hits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commendations" ADD CONSTRAINT "commendations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commendations" ADD CONSTRAINT "commendations_given_by_users_id_fk" FOREIGN KEY ("given_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "boss_hits_challenge_idx" ON "boss_hits" USING btree ("challenge_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "boss_bug_once_idx" ON "boss_hits" USING btree ("challenge_id","bug") WHERE bug is not null;--> statement-breakpoint
CREATE INDEX "commendations_user_idx" ON "commendations" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_sealed_by_users_id_fk" FOREIGN KEY ("sealed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boss_hits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "commendations" ENABLE ROW LEVEL SECURITY;
