CREATE TABLE "diary_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"entry_date" text NOT NULL,
	"meal" text NOT NULL,
	"eaten_at" text,
	"title" text NOT NULL,
	"recipe_id" integer,
	"grams" double precision DEFAULT 0 NOT NULL,
	"kcal" double precision DEFAULT 0 NOT NULL,
	"protein" double precision DEFAULT 0 NOT NULL,
	"fat" double precision DEFAULT 0 NOT NULL,
	"carbs" double precision DEFAULT 0 NOT NULL,
	"fiber" double precision DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"unit" text DEFAULT 'g' NOT NULL,
	"kcal" double precision DEFAULT 0 NOT NULL,
	"protein" double precision DEFAULT 0 NOT NULL,
	"fat" double precision DEFAULT 0 NOT NULL,
	"carbs" double precision DEFAULT 0 NOT NULL,
	"fiber" double precision DEFAULT 0 NOT NULL,
	"piece_weight_g" double precision,
	"price_per_100" double precision DEFAULT 0 NOT NULL,
	"kosher_status" text DEFAULT 'clean' NOT NULL,
	"kosher_note" text,
	"is_custom" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ingredients_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "meal_plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_date" text NOT NULL,
	"slot" text NOT NULL,
	"recipe_id" integer NOT NULL,
	"servings" double precision DEFAULT 2 NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meal_plan_slot_unique" UNIQUE("plan_date","slot")
);
--> statement-breakpoint
CREATE TABLE "pantry_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"ingredient_id" integer NOT NULL,
	"amount_g" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pantry_ingredient_unique" UNIQUE("ingredient_id")
);
--> statement-breakpoint
CREATE TABLE "price_catalog" (
	"id" serial PRIMARY KEY NOT NULL,
	"ingredient_id" integer NOT NULL,
	"chain" text NOT NULL,
	"pack_grams" double precision DEFAULT 500 NOT NULL,
	"pack_price" double precision DEFAULT 0 NOT NULL,
	"in_stock" boolean DEFAULT true NOT NULL,
	"source" text DEFAULT 'orientir' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_catalog_unique" UNIQUE("ingredient_id","chain")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text DEFAULT 'Хозяин кухни' NOT NULL,
	"sex" text DEFAULT 'female' NOT NULL,
	"age" integer DEFAULT 34 NOT NULL,
	"height_cm" double precision DEFAULT 168 NOT NULL,
	"weight_kg" double precision DEFAULT 66 NOT NULL,
	"activity" text DEFAULT 'medium' NOT NULL,
	"goal" text DEFAULT 'maintain' NOT NULL,
	"vessel_volume_ml" integer DEFAULT 3000 NOT NULL,
	"target_weight_kg" double precision DEFAULT 62 NOT NULL,
	"weekly_pace" double precision DEFAULT 0.5 NOT NULL,
	"meals_per_day" integer DEFAULT 3 NOT NULL,
	"city" text DEFAULT 'Заокский' NOT NULL,
	"location_lat" double precision DEFAULT 54.735 NOT NULL,
	"location_lng" double precision DEFAULT 37.4006 NOT NULL,
	"kitchen_tools" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"custom_kitchen_tools" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredients" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipe_id" integer NOT NULL,
	"ingredient_id" integer NOT NULL,
	"amount_g" double precision DEFAULT 0 NOT NULL,
	"note" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "recipe_ingredient_unique" UNIQUE("recipe_id","ingredient_id")
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"category" text NOT NULL,
	"devices" jsonb NOT NULL,
	"base_volume_ml" integer,
	"base_servings" double precision DEFAULT 4 NOT NULL,
	"prep_minutes" integer DEFAULT 15 NOT NULL,
	"cook_minutes" integer DEFAULT 30 NOT NULL,
	"kind" text DEFAULT 'dish' NOT NULL,
	"equipment" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pieces_per_batch" integer,
	"piece_weight_g" double precision,
	"steps" jsonb NOT NULL,
	"tips" text DEFAULT '' NOT NULL,
	"emoji" text DEFAULT '🍽️' NOT NULL,
	"accent" text DEFAULT 'moss' NOT NULL,
	"is_custom" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "store_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"ingredient_id" integer NOT NULL,
	"pack_grams" double precision DEFAULT 500 NOT NULL,
	"pack_price" double precision DEFAULT 0 NOT NULL,
	"in_stock" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_price_unique" UNIQUE("store_id","ingredient_id")
);
--> statement-breakpoint
CREATE TABLE "stores" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain" text NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"city" text DEFAULT 'Москва' NOT NULL,
	"region" text DEFAULT 'Москва' NOT NULL,
	"lat" double precision DEFAULT 55.7558 NOT NULL,
	"lng" double precision DEFAULT 37.6173 NOT NULL,
	"distance_km" double precision DEFAULT 1 NOT NULL,
	"open_till" text DEFAULT '22:00' NOT NULL,
	"online_catalog" boolean DEFAULT true NOT NULL,
	"online_url" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text,
	"google_sub" text,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_google_sub_unique" UNIQUE("google_sub")
);
--> statement-breakpoint
CREATE TABLE "water_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"log_date" text NOT NULL,
	"glasses" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "water_logs_log_date_unique" UNIQUE("log_date")
);
--> statement-breakpoint
CREATE TABLE "weight_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"log_date" text NOT NULL,
	"weight_kg" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weight_logs_log_date_unique" UNIQUE("log_date")
);
--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plans" ADD CONSTRAINT "meal_plans_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_items_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog" ADD CONSTRAINT "price_catalog_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_prices" ADD CONSTRAINT "store_prices_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_prices" ADD CONSTRAINT "store_prices_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE cascade ON UPDATE no action;