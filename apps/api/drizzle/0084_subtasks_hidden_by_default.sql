ALTER TABLE "project" ALTER COLUMN "include_subtasks" SET DEFAULT false;--> statement-breakpoint
-- Existing projects only held the old default, so they follow the new one:
-- subtasks stay inside their parent until a project opts back in.
UPDATE "project" SET "include_subtasks" = false WHERE "include_subtasks" = true;
