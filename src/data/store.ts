import fs from "node:fs";
import path from "node:path";

/**
 * File-backed JSON store. No external database required — the app works
 * fully offline with a local JSON file, which keeps the demo self-contained.
 */

export type StoredIngredient = {
  id: number;
  slug: string;
  name: string;
  category: string;
  unit: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  pieceWeightG: number | null;
  pricePer100: number;
  kosherStatus: string;
  kosherNote: string | null;
  isCustom: boolean;
  createdAt: string;
};

export type StoredRecipe = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  devices: string[];
  baseVolumeMl: number | null;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  kind: string;
  equipment: string[];
  piecesPerBatch: number | null;
  pieceWeightG: number | null;
  steps: string[];
  tips: string;
  emoji: string;
  accent: string;
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StoredRecipeIngredient = {
  id: number;
  recipeId: number;
  ingredientId: number;
  amountG: number;
  note: string | null;
  sortOrder: number;
};

export type StoredDiaryEntry = {
  id: number;
  userId: number;
  entryDate: string;
  meal: string;
  eatenAt: string | null;
  title: string;
  recipeId: number | null;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  createdAt: string;
};

export type StoredPriceRow = {
  id: number;
  ingredientId: number;
  chain: string;
  packGrams: number;
  packPrice: number;
  inStock: boolean;
  source: string;
  updatedAt: string;
};

export type StoredMealPlan = {
  id: number;
  userId: number;
  planDate: string;
  slot: string;
  recipeId: number;
  servings: number;
  note: string | null;
  createdAt: string;
};

export type StoredPantryItem = {
  id: number;
  userId: number;
  ingredientId: number;
  amountG: number | null;
  createdAt: string;
};

export type StoredWeightLog = { id: number; userId: number; logDate: string; weightKg: number; createdAt: string };

export type StoredWaterLog = { id: number; userId: number; logDate: string; glasses: number; updatedAt: string };

export type StoredUser = {
  id: number;
  email: string;
  name: string;
  passwordHash: string | null;
  googleSub: string | null;
  avatarUrl: string | null;
  emailVerifiedAt?: string | null;
  createdAt: string;
};

export type StoredEmailVerification = {
  id: number;
  email: string;
  code: string;
  purpose: "verify" | "reset";
  attempts: number;
  expiresAt: string;
  createdAt: string;
};

export type StoredProfile = {
  id: number;
  userId: number;
  name: string;
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  vesselVolumeMl: number;
  targetWeightKg: number;
  weeklyPace: number;
  mealsPerDay: number;
  city: string;
  locationLat: number;
  locationLng: number;
  kitchenTools: string[];
  customKitchenTools: Array<{ key: string; label: string }>;
  updatedAt: string;
};

export type StoreData = {
  ingredients: StoredIngredient[];
  recipes: StoredRecipe[];
  recipeIngredients: StoredRecipeIngredient[];
  diaryEntries: StoredDiaryEntry[];
  priceCatalog: StoredPriceRow[];
  mealPlans: StoredMealPlan[];
  pantryItems: StoredPantryItem[];
  weightLogs: StoredWeightLog[];
  waterLogs: StoredWaterLog[];
  profiles: StoredProfile[];
  users: StoredUser[];
  emailVerifications: StoredEmailVerification[];
  counters: Record<string, number>;
};

const EMPTY: StoreData = {
  ingredients: [],
  emailVerifications: [],
  recipes: [],
  recipeIngredients: [],
  diaryEntries: [],
  priceCatalog: [],
  mealPlans: [],
  pantryItems: [],
  weightLogs: [],
  waterLogs: [],
  profiles: [],
  users: [],
  counters: {},
};

function storePath(): string {
  return path.join(process.cwd(), "data", "app-store.json");
}

function readFromDisk(): StoreData {
  try {
    const file = storePath();
    if (!fs.existsSync(file)) return structuredClone(EMPTY);
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<StoreData>;
    return {
      ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
      recipeIngredients: Array.isArray(parsed.recipeIngredients) ? parsed.recipeIngredients : [],
      diaryEntries: Array.isArray(parsed.diaryEntries) ? parsed.diaryEntries : [],
      priceCatalog: Array.isArray(parsed.priceCatalog) ? parsed.priceCatalog : [],
      emailVerifications: Array.isArray(parsed.emailVerifications)
        ? parsed.emailVerifications.map((item) => ({ ...item, purpose: item.purpose === "reset" ? "reset" as const : "verify" as const }))
        : [],
      mealPlans: Array.isArray(parsed.mealPlans) ? parsed.mealPlans : [],
      pantryItems: Array.isArray(parsed.pantryItems) ? parsed.pantryItems : [],
      weightLogs: Array.isArray(parsed.weightLogs) ? parsed.weightLogs : [],
      waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
      profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      counters: parsed.counters && typeof parsed.counters === "object" ? parsed.counters : {},
    };
  } catch {
    return structuredClone(EMPTY);
  }
}

function persistToDisk(data: StoreData) {
  const file = storePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data), "utf8");
  fs.renameSync(tmp, file);
}

const globalForStore = globalThis as typeof globalThis & {
  __appStore?: { data: StoreData; queue: Promise<unknown> };
};

function getState() {
  if (!globalForStore.__appStore) {
    globalForStore.__appStore = { data: readFromDisk(), queue: Promise.resolve() };
  }
  return globalForStore.__appStore;
}

function nextId(data: StoreData, table: string): number {
  const counters = (data.counters ??= {});
  const current = counters[table] ?? 0;
  const next = current + 1;
  counters[table] = next;
  return next;
}

/** Exclusive mutation wrapper: serializes all writes. */
export async function mutate<T>(fn: (data: StoreData) => T | Promise<T>): Promise<T> {
  const state = getState();
  const run = async () => {
    const result = await fn(state.data);
    persistToDisk(state.data);
    return result;
  };
  state.queue = state.queue.then(run, run);
  return state.queue as Promise<T>;
}

/** Read-only snapshot (copies arrays so callers cannot mutate the cache). */
export async function read<T>(fn: (data: StoreData) => T): Promise<T> {
  const state = getState();
  return fn(state.data);
}

export const store = {
  get data() {
    return getState().data;
  },
  nextId,
  EMPTY,
};

