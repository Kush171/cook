export type Nutrients = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  kj: number;
};

export type NutrientPer100 = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
};

export type IngredientLite = NutrientPer100 & {
  id: number;
  slug: string;
  name: string;
  unit: string;
  pieceWeightG: number | null;
  category: string;
  kosherStatus: string;
  kosherNote: string | null;
  isCustom: boolean;
  pricePer100: number;
};

export type RecipeItemLite = {
  amountG: number;
  note: string | null;
  ingredient: IngredientLite;
};

export type RecipeLite = {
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
};

export type RecipeFull = RecipeLite & { items: RecipeItemLite[] };

export const zeroNutrients = (): Nutrients => ({
  kcal: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  fiber: 0,
  kj: 0,
});

export const kcalToKj = (kcal: number) => Math.round(kcal * 4.184 * 10) / 10;

export const round1 = (n: number) => Math.round(n * 10) / 10;

export function nutrientForAmount(per100: NutrientPer100, grams: number): Nutrients {
  const k = grams / 100;
  const kcal = per100.kcal * k;
  return {
    kcal: round1(kcal),
    protein: round1(per100.protein * k),
    fat: round1(per100.fat * k),
    carbs: round1(per100.carbs * k),
    fiber: round1(per100.fiber * k),
    kj: kcalToKj(kcal),
  };
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return {
    kcal: round1(a.kcal + b.kcal),
    protein: round1(a.protein + b.protein),
    fat: round1(a.fat + b.fat),
    carbs: round1(a.carbs + b.carbs),
    fiber: round1(a.fiber + b.fiber),
    kj: round1(a.kj + b.kj),
  };
}

export function scaleNutrients(a: Nutrients, factor: number): Nutrients {
  return {
    kcal: round1(a.kcal * factor),
    protein: round1(a.protein * factor),
    fat: round1(a.fat * factor),
    carbs: round1(a.carbs * factor),
    fiber: round1(a.fiber * factor),
    kj: round1(a.kj * factor),
  };
}

export type ScaledItem = {
  name: string;
  unit: string;
  amountG: number;
  displayAmount: string;
  note: string | null;
  kcal: number;
  ingredientId: number;
};

export type ScaledRecipe = {
  factor: number;
  targetVolumeMl: number | null;
  servings: number;
  totalGrams: number;
  items: ScaledItem[];
  total: Nutrients;
  per100: Nutrients;
  perServing: Nutrients;
  kcalPerServing: number;
};

const formatAmount = (item: RecipeItemLite, grams: number) => {
  const pieceWeight = item.ingredient.pieceWeightG;
  if (pieceWeight && pieceWeight > 0) {
    const pieces = grams / pieceWeight;
    if (Math.abs(pieces - Math.round(pieces)) < 0.12 && pieces >= 0.9) {
      return `${Math.round(grams)} ${item.ingredient.unit === "ml" ? "мл" : "г"} · ${Math.round(pieces)} шт`;
    }
  }
  const unit = item.ingredient.unit === "ml" ? "мл" : "г";
  return `${Math.round(grams)} ${unit}`;
};

export function computeRecipe(recipe: RecipeFull, targetVolumeMl?: number | null): ScaledRecipe {
  const volume = targetVolumeMl && targetVolumeMl > 0 ? targetVolumeMl : recipe.baseVolumeMl ?? null;
  const factor =
    volume && recipe.baseVolumeMl && recipe.baseVolumeMl > 0 ? volume / recipe.baseVolumeMl : 1;
  const items: ScaledItem[] = recipe.items.map((item) => {
    const grams = item.amountG * factor;
    return {
      name: item.ingredient.name,
      unit: item.ingredient.unit,
      amountG: round1(grams),
      displayAmount: formatAmount(item, grams),
      note: item.note,
      kcal: round1((item.ingredient.kcal * grams) / 100),
      ingredientId: item.ingredient.id,
    };
  });
  const total = recipe.items.reduce(
    (acc, item) => addNutrients(acc, nutrientForAmount(item.ingredient, item.amountG * factor)),
    zeroNutrients(),
  );
  const totalGrams = round1(items.reduce((acc, item) => acc + item.amountG, 0));
  const per100 = totalGrams > 0 ? scaleNutrients(total, 100 / totalGrams) : zeroNutrients();
  const servings = Math.max(round1(recipe.baseServings * factor), 0.5);
  const perServing = scaleNutrients(total, 1 / servings);
  return {
    factor,
    targetVolumeMl: volume,
    servings,
    totalGrams,
    items,
    total,
    per100,
    perServing,
    kcalPerServing: perServing.kcal,
  };
}

export function nutrientsForGrams(per100: NutrientPer100, grams: number) {
  return nutrientForAmount(per100, grams);
}

export type Targets = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
};

export function computeTargets(profile: {
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  targetWeightKg?: number;
  weeklyPace?: number;
}): Targets {
  const base =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.sex === "male" ? 5 : -161);
  const activityFactor =
    { low: 1.2, medium: 1.375, high: 1.55, athlete: 1.725 }[profile.activity] ?? 1.375;
  const tdee = base * activityFactor;
  const pace = Math.min(Math.max(profile.weeklyPace ?? 0.5, 0.1), 1);
  const dailyDelta = (pace * 7700) / 7;
  let kcal: number;
  if (profile.goal === "lose") {
    const floor = base * 1.05;
    kcal = Math.round(Math.max(tdee - dailyDelta, floor));
  } else if (profile.goal === "gain") {
    kcal = Math.round(tdee + dailyDelta * 0.7);
  } else {
    kcal = Math.round(tdee);
  }
  const referenceWeight =
    profile.goal === "lose" && profile.targetWeightKg
      ? Math.min(profile.weightKg, Math.max(profile.targetWeightKg, profile.weightKg * 0.6))
      : profile.weightKg;
  const proteinPerKg = profile.goal === "lose" ? 1.9 : profile.goal === "gain" ? 1.8 : 1.5;
  const protein = Math.round(referenceWeight * proteinPerKg);
  const fat = Math.round(Math.max(profile.weightKg * 0.9, (kcal * 0.25) / 9));
  const carbs = Math.max(Math.round((kcal - protein * 4 - fat * 9) / 4), 60);
  const fiber = Math.round(Math.max((kcal / 1000) * 14, 25));
  return { kcal, protein, fat, carbs, fiber };
}

export const fmt = (n: number, digits = 0) =>
  new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(n) ? n : 0);
