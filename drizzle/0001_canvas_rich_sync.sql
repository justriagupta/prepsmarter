ALTER TABLE "assignments" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "points_possible" double precision;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "score" double precision;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "grade" text;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "submission_comments" jsonb;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "grade" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "grade_score" double precision;