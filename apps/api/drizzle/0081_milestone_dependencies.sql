CREATE TABLE "milestone_dependency" (
	"id" text PRIMARY KEY NOT NULL,
	"blocker_milestone_id" text NOT NULL,
	"blocked_milestone_id" text NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "milestone_dependency" ADD CONSTRAINT "milestone_dependency_blocker_milestone_id_milestone_id_fk" FOREIGN KEY ("blocker_milestone_id") REFERENCES "public"."milestone"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "milestone_dependency" ADD CONSTRAINT "milestone_dependency_blocked_milestone_id_milestone_id_fk" FOREIGN KEY ("blocked_milestone_id") REFERENCES "public"."milestone"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "milestone_dependency_pair_idx" ON "milestone_dependency" USING btree ("blocker_milestone_id","blocked_milestone_id");--> statement-breakpoint
CREATE INDEX "milestone_dependency_blocked_idx" ON "milestone_dependency" USING btree ("blocked_milestone_id");