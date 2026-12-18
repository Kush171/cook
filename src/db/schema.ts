import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  googleSub: text("google_sub").unique(),
  avatarUrl: text("avatar_url"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});


export const ingredients = pgTable("ingredients", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull().default("g"),
  kcal: doublePrecision("kcal").notNull().default(0),
  protein: doublePrecision("protein").notNull().default(0),
  fat: doublePrecision("fat").notNull().default(0),
  carbs: doublePrecision("carbs").notNull().default(0),
  fiber: doublePrecision("fiber").notNull().default(0),
  pieceWeightG: doublePrecision("piece_weight_g"),
  pricePer100: doublePrecision("price_per_100").notNull().default(0),
  kosherStatus: text("kosher_status").notNull().default("clean"),
  kosherNote: text("kosher_note"),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const recipes = pgTable("recipes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  category: text("category").notNull(),
  devices: jsonb("devices").$type<string[]>().notNull(),
  baseVolumeMl: integer("base_volume_ml"),
  baseServings: doublePrecision("base_servings").notNull().default(4),
  prepMinutes: integer("prep_minutes").notNull().default(15),
  cookMinutes: integer("cook_minutes").notNull().default(30),
  kind: text("kind").notNull().default("dish"),
  equipment: jsonb("equipment").$type<string[]>().notNull().default([]),
  piecesPerBatch: integer("pieces_per_batch"),
  pieceWeightG: doublePrecision("piece_weight_g"),
  steps: jsonb("steps").$type<string[]>().notNull(),
  tips: text("tips").notNull().default(""),
  emoji: text("emoji").notNull().default("🍽️"),
  accent: text("accent").notNull().default("moss"),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: serial("id").primaryKey(),
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "restrict" }),
    amountG: doublePrecision("amount_g").notNull().default(0),
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [unique("recipe_ingredient_unique").on(table.recipeId, table.ingredientId)],
);

export const diaryEntries = pgTable("diary_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  entryDate: text("entry_date").notNull(),
  meal: text("meal").notNull(),
  eatenAt: text("eaten_at"),
  title: text("title").notNull(),
  recipeId: integer("recipe_id").references(() => recipes.id, { onDelete: "set null" }),
  grams: doublePrecision("grams").notNull().default(0),
  kcal: doublePrecision("kcal").notNull().default(0),
  protein: doublePrecision("protein").notNull().default(0),
  fat: doublePrecision("fat").notNull().default(0),
  carbs: doublePrecision("carbs").notNull().default(0),
  fiber: doublePrecision("fiber").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("diary_user_entry_date_idx").on(table.userId, table.entryDate)]);

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  chain: text("chain").notNull(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull().default("Москва"),
  region: text("region").notNull().default("Москва"),
  lat: doublePrecision("lat").notNull().default(55.7558),
  lng: doublePrecision("lng").notNull().default(37.6173),
  distanceKm: doublePrecision("distance_km").notNull().default(1),
  openTill: text("open_till").notNull().default("22:00"),
  onlineCatalog: boolean("online_catalog").notNull().default(true),
  onlineUrl: text("online_url").notNull().default(""),
});

export const storePrices = pgTable(
  "store_prices",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    packGrams: doublePrecision("pack_grams").notNull().default(500),
    packPrice: doublePrecision("pack_price").notNull().default(0),
    inStock: boolean("in_stock").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("store_price_unique").on(table.storeId, table.ingredientId)],
);

export const priceCatalog = pgTable(
  "price_catalog",
  {
    id: serial("id").primaryKey(),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    chain: text("chain").notNull(),
    packGrams: doublePrecision("pack_grams").notNull().default(500),
    packPrice: doublePrecision("pack_price").notNull().default(0),
    inStock: boolean("in_stock").notNull().default(true),
    source: text("source").notNull().default("orientir"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("price_catalog_unique").on(table.ingredientId, table.chain)],
);

export const mealPlans = pgTable(
  "meal_plans",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planDate: text("plan_date").notNull(),
    slot: text("slot").notNull(),
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    servings: doublePrecision("servings").notNull().default(2),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("meal_plan_slot_unique").on(table.userId, table.planDate, table.slot)],
);

export const waterLogs = pgTable(
  "water_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    glasses: integer("glasses").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("water_log_unique").on(table.userId, table.logDate)],
);

export const pantryItems = pgTable(
  "pantry_items",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    amountG: doublePrecision("amount_g"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("pantry_ingredient_unique").on(table.userId, table.ingredientId)],
);

export const weightLogs = pgTable(
  "weight_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("weight_log_unique").on(table.userId, table.logDate)],
);

export const profiles = pgTable(
  "profiles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull().default("Хозяин кухни"),
    sex: text("sex").notNull().default("female"),
    age: integer("age").notNull().default(34),
    heightCm: doublePrecision("height_cm").notNull().default(168),
    weightKg: doublePrecision("weight_kg").notNull().default(66),
    activity: text("activity").notNull().default("medium"),
    goal: text("goal").notNull().default("maintain"),
    vesselVolumeMl: integer("vessel_volume_ml").notNull().default(3000),
    targetWeightKg: doublePrecision("target_weight_kg").notNull().default(62),
    weeklyPace: doublePrecision("weekly_pace").notNull().default(0.5),
    mealsPerDay: integer("meals_per_day").notNull().default(3),
    city: text("city").notNull().default("Заокский"),
    locationLat: doublePrecision("location_lat").notNull().default(54.735),
    locationLng: doublePrecision("location_lng").notNull().default(37.4006),
    kitchenTools: jsonb("kitchen_tools").$type<string[]>().notNull().default([]),
    customKitchenTools: jsonb("custom_kitchen_tools")
      .$type<Array<{ key: string; label: string }>>()
      .notNull()
      .default([]),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export type IngredientRow = typeof ingredients.$inferSelect;
export type RecipeRow = typeof recipes.$inferSelect;
export type RecipeIngredientRow = typeof recipeIngredients.$inferSelect;
export type DiaryEntryRow = typeof diaryEntries.$inferSelect;
export type PriceCatalogRow = typeof priceCatalog.$inferSelect;
export type MealPlanRow = typeof mealPlans.$inferSelect;
export type PantryItemRow = typeof pantryItems.$inferSelect;
export type WeightLogRow = typeof weightLogs.$inferSelect;
export type WaterLogRow = typeof waterLogs.$inferSelect;
export type StoreRow = typeof stores.$inferSelect;
export type StorePriceRow = typeof storePrices.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;

export type UserRow = typeof users.$inferSelect;

export const emailVerifications = pgTable("email_verifications", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  code: text("code").notNull(),
  purpose: text("purpose").notNull().default("verify"),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EmailVerificationRow = typeof emailVerifications.$inferSelect;
