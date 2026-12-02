CREATE TABLE "cycle_snapshot" (
	"cycle_id" text NOT NULL,
	"day" date NOT NULL,
	"scope_points" integer DEFAULT 0 NOT NULL,
	"scope_count" integer DEFAULT 0 NOT NULL,
	"started_points" integer DEFAULT 0 NOT NULL,
	"completed_points" integer DEFAULT 0 NOT NULL,
	"completed_count" integer DEFAULT 0 NOT NULL,
	"unestimated_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "cycle_snapshot_cycle_id_day_pk" PRIMARY KEY("cycle_id","day")
);
--> statement-breakpoint
CREATE TABLE "cycle" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"number" integer NOT NULL,
	"name" text,
	"description" text,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"closed_at" timestamp,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "cycle_project_number_unique" UNIQUE("project_id","number")
);
--> statement-breakpoint
CREATE TABLE "cycle_task_outcome" (
	"cycle_id" text NOT NULL,
	"task_id" text NOT NULL,
	"points" integer,
	"assignee_id" text,
	"priority" text NOT NULL,
	"milestone_id" text,
	"outcome" text NOT NULL,
	"carried_to_cycle_id" text,
	CONSTRAINT "cycle_task_outcome_cycle_id_task_id_pk" PRIMARY KEY("cycle_id","task_id"),
	CONSTRAINT "cycle_task_outcome_outcome_check" CHECK ("cycle_task_outcome"."outcome" in ('completed', 'carried_over', 'canceled'))
);
--> statement-breakpoint
CREATE TABLE "project_cycle_settings" (
	"project_id" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"cadence" text DEFAULT 'two_weeks' NOT NULL,
	"start_weekday" smallint DEFAULT 1 NOT NULL,
	"upcoming_count" smallint DEFAULT 2 NOT NULL,
	"time_zone" text DEFAULT 'UTC' NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "project_cycle_settings_cadence_check" CHECK ("project_cycle_settings"."cadence" in ('week', 'two_weeks', 'month')),
	CONSTRAINT "project_cycle_settings_start_weekday_check" CHECK ("project_cycle_settings"."start_weekday" between 0 and 6),
	CONSTRAINT "project_cycle_settings_upcoming_count_check" CHECK ("project_cycle_settings"."upcoming_count" between 1 and 6)
);
--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "estimate" integer;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "cycle_id" text;--> statement-breakpoint
ALTER TABLE "cycle_snapshot" ADD CONSTRAINT "cycle_snapshot_cycle_id_cycle_id_fk" FOREIGN KEY ("cycle_id") REFERENCES "public"."cycle"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle" ADD CONSTRAINT "cycle_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle_task_outcome" ADD CONSTRAINT "cycle_task_outcome_cycle_id_cycle_id_fk" FOREIGN KEY ("cycle_id") REFERENCES "public"."cycle"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle_task_outcome" ADD CONSTRAINT "cycle_task_outcome_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle_task_outcome" ADD CONSTRAINT "cycle_task_outcome_assignee_id_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle_task_outcome" ADD CONSTRAINT "cycle_task_outcome_milestone_id_milestone_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestone"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cycle_task_outcome" ADD CONSTRAINT "cycle_task_outcome_carried_to_cycle_id_cycle_id_fk" FOREIGN KEY ("carried_to_cycle_id") REFERENCES "public"."cycle"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "project_cycle_settings" ADD CONSTRAINT "project_cycle_settings_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "cycle_project_starts_on_idx" ON "cycle" USING btree ("project_id","starts_on");--> statement-breakpoint
CREATE INDEX "cycle_task_outcome_taskId_idx" ON "cycle_task_outcome" USING btree ("task_id");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_cycle_id_cycle_id_fk" FOREIGN KEY ("cycle_id") REFERENCES "public"."cycle"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "task_cycleId_idx" ON "task" USING btree ("cycle_id");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_estimate_check" CHECK ("task"."estimate" between 0 and 100);