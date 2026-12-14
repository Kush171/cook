export const CATEGORIES = [
  { key: "breakfast", label: "Завтрак", title: "Завтраки", emoji: "🌅" },
  { key: "first", label: "Первое", title: "Первые блюда", emoji: "🍲" },
  { key: "second", label: "Второе", title: "Вторые блюда", emoji: "🍛" },
  { key: "bakery", label: "Выпечка", title: "Выпечка", emoji: "🥐" },
  { key: "smoothies", label: "Смузи", title: "Смузи и напитки", emoji: "🥤" },
  { key: "other", label: "Прочее", title: "Салаты, закуски и каши", emoji: "🥗" },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export const DEVICES = [
  { key: "pot", label: "Кастрюля", emoji: "🍲" },
  { key: "multicooker", label: "Мультиварка", emoji: "♨️" },
  { key: "pan", label: "Сковорода", emoji: "🍳" },
  { key: "oven", label: "Духовка", emoji: "🔥" },
  { key: "air-fryer", label: "Аэрогриль", emoji: "🍟" },
  { key: "none", label: "Без плиты", emoji: "🥗" },
] as const;

export type DeviceKey = (typeof DEVICES)[number]["key"];

export const deviceLabel = (key: string) =>
  DEVICES.find((device) => device.key === key)?.label ?? key;

export const categoryLabel = (key: string) =>
  CATEGORIES.find((category) => category.key === key)?.label ?? key;

export const MEALS = [
  { key: "breakfast", label: "Завтрак", emoji: "🌅" },
  { key: "second-breakfast", label: "Второй завтрак", emoji: "🥛" },
  { key: "lunch", label: "Обед", emoji: "☀️" },
  { key: "snack", label: "Перекус", emoji: "🍎" },
  { key: "smoothie", label: "Смузи", emoji: "🥤" },
  { key: "dinner", label: "Ужин", emoji: "🌙" },
  { key: "evening", label: "Вечерний приём", emoji: "🌜" },
] as const;

export const BREAKFAST_PATTERN =
  /каш|овсян|сырник|олад|блин|смузи|запеканк|яичниц|омлет|фруктов|тост|хлеб|леп[её]ш|бутерброд|творожн|яблоки, запеч|завтрак|завтр/i;

export const isBreakfastTitle = (title: string) => BREAKFAST_PATTERN.test(title);

export const mealEmoji = (key: string) =>
  MEALS.find((meal) => meal.key === key)?.emoji ?? "🍽️";

export const mealLabel = (key: string) =>
  MEALS.find((meal) => meal.key === key)?.label ?? key;

export const INGREDIENT_CATEGORIES = [
  "Мясо и рыба",
  "Овощи",
  "Крупы и бобовые",
  "Молочное",
  "Яйца",
  "Фрукты и сухофрукты",
  "Бакалея",
  "Зелень и специи",
  "Напитки",
  "Прочее",
] as const;

export const ACCENTS: Record<string, { tile: string; soft: string; text: string }> = {
  moss: { tile: "from-[#2f4a3a] to-[#6d8b6b]", soft: "bg-[#e7efe5]", text: "text-[#2f4a3a]" },
  clay: { tile: "from-[#b4552f] to-[#e29a63]", soft: "bg-[#f8e6d8]", text: "text-[#a44826]" },
  gold: { tile: "from-[#a8812f] to-[#e2c377]", soft: "bg-[#f7eed5]", text: "text-[#8a6820]" },
  ocean: { tile: "from-[#2b5566] to-[#7ba7ae]", soft: "bg-[#e2eef0]", text: "text-[#255263]" },
  berry: { tile: "from-[#7c2f47] to-[#c98a92]", soft: "bg-[#f6e3e5]", text: "text-[#712a40]" },
  sage: { tile: "from-[#5b7a52] to-[#a9bf8a]", soft: "bg-[#eaf0df]", text: "text-[#4c6a44]" },
};

export const accentOf = (key: string) => ACCENTS[key] ?? ACCENTS.moss;

export const volumePresets = (baseVolume: number | null, kind: string) => {
  if (!baseVolume) return [];
  const base = baseVolume;
  if (kind === "baking") {
    return [Math.round(base * 0.67), base, Math.round(base * 1.33)].filter(
      (value, index, arr) => arr.indexOf(value) === index,
    );
  }
  const presets = new Set<number>([2000, 3000, 4000, 5000, 6000]);
  presets.add(base);
  return Array.from(presets)
    .filter((value) => value >= 1000 && value <= Math.max(6000, base))
    .sort((a, b) => a - b);
};

export const CHAINS: Record<string, { label: string; color: string; logo: string }> = {
  pyaterochka: { label: "Пятёрочка", color: "#e11b22", logo: "5" },
  magnit: { label: "Магнит", color: "#d81f2a", logo: "М" },
};
