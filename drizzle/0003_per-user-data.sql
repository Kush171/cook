-- Per-user data layer
ALTER TABLE "meal_plans" DROP CONSTRAINT "meal_plan_slot_unique";--> statement-breakpoint
ALTER TABLE "pantry_items" DROP CONSTRAINT "pantry_ingredient_unique";--> statement-breakpoint
ALTER TABLE "water_logs" DROP CONSTRAINT "water_logs_log_date_unique";--> statement-breakpoint
ALTER TABLE "weight_logs" DROP CONSTRAINT "weight_logs_log_date_unique";--> statement-breakpoint

ALTER TABLE "diary_entries" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "meal_plans" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "pantry_items" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "water_logs" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "weight_logs" ADD COLUMN "user_id" integer;--> statement-breakpoint

UPDATE "diary_entries" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint
UPDATE "meal_plans" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint
UPDATE "pantry_items" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint
UPDATE "profiles" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint
UPDATE "water_logs" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint
UPDATE "weight_logs" SET "user_id" = (SELECT id FROM users WHERE email = 'kushnarev.sermon@gmail.com') WHERE "user_id" IS NULL;--> statement-breakpoint

ALTER TABLE "diary_entries" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "meal_plans" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "pantry_items" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "water_logs" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "weight_logs" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint

ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plans" ADD CONSTRAINT "meal_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "water_logs" ADD CONSTRAINT "water_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weight_logs" ADD CONSTRAINT "weight_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

CREATE INDEX "diary_user_entry_date_idx" ON "diary_entries" USING btree ("user_id","entry_date");--> statement-breakpoint
ALTER TABLE "meal_plans" ADD CONSTRAINT "meal_plan_slot_unique" UNIQUE("user_id","plan_date","slot");--> statement-breakpoint
ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_ingredient_unique" UNIQUE("user_id","ingredient_id");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_unique" UNIQUE("user_id");--> statement-breakpoint
ALTER TABLE "water_logs" ADD CONSTRAINT "water_log_unique" UNIQUE("user_id","log_date");--> statement-breakpoint
ALTER TABLE "weight_logs" ADD CONSTRAINT "weight_log_unique" UNIQUE("user_id","log_date");--> statement-breakpoint
