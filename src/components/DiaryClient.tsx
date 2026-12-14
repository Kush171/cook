"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Badge, EmptyState, MacroRow } from "@/components/ui";
import { MEALS, accentOf, categoryLabel, mealEmoji, mealLabel } from "@/lib/constants";
import { fmt, nutrientsForGrams } from "@/lib/nutrition";
import type { DiaryRecipeOption } from "@/lib/cards";
import { relativeDayLabel, shiftISODate, todayISO } from "@/lib/date";

export type DiaryEntryView = {
  id: number;
  meal: string;
  eatenAt: string | null;
  title: string;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  recipeId: number | null;
};

export type DiaryRecommendation = {
  slug: string;
  title: string;
  emoji: string;
  accent: string;
  category: string;
  kcal: number;
  protein: number;
  fiber: number;
  reason: string;
};

export type DiaryProductOption = {
  id: number;
  name: string;
  category: string;
  unit: string;
  per100: {
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
  shopChains: string[];
  bestPricePer100: number | null;
};

type Props = {
  date: string;
  entries: DiaryEntryView[];
  totals: { kcal: number; protein: number; fat: number; carbs: number; fiber: number; kj: number };
  targets: { kcal: number; protein: number; fat: number; carbs: number; fiber: number };
  recipes: DiaryRecipeOption[];
  products: DiaryProductOption[];
  recommendations: DiaryRecommendation[];
  advice: string[];
  counsels: string[];
  water: number;
  quote: import("@/lib/quotes").Quote | null;
};

const pluralItems = (n: number) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 19) return "блюд";
  if (mod10 === 1) return "блюдо";
  if (mod10 >= 2 && mod10 <= 4) return "блюда";
  return "блюд";
};

const minutes = (time: string | null) => {
  if (!time) return 0;
  const [hours, mins] = time.split(":").map(Number);
  return (hours || 0) * 60 + (mins || 0);
};

type MealItem = {
  key: string;
  kind: "recipe" | "product";
  id: number;
  title: string;
  emoji: string;
  badge: string;
  per100: { kcal: number; protein: number; fat: number; carbs: number; fiber: number };
  grams: number;
  composition?: Array<{ name: string; grams: number }>;
  shopChains?: string[];
};

export default function DiaryClient({
  date,
  entries,
  totals,
  targets,
  recipes,
  products,
  recommendations,
  advice,
  counsels,
  water,
  quote,
}: Props) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState<"search" | "manual">("search");
  const [meal, setMeal] = useState("lunch");
  const [eatenAt, setEatenAt] = useState("");
  const [customMeal, setCustomMeal] = useState("");
  const [waterCount, setWaterCount] = useState(water);
  const [waterBusy, setWaterBusy] = useState(false);
  const [mealItems, setMealItems] = useState<MealItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [manual, setManual] = useState({
    title: "",
    grams: "",
    kcal: "",
    protein: "",
    fat: "",
    carbs: "",
    fiber: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showProCounsel, setShowProCounsel] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const searchQueryTrimmed = searchQuery.trim().toLowerCase();
  const quickRecipes = useMemo(() => recipes, [recipes]);
  const quickProducts = useMemo(() => products, [products]);

  const searchMatches = useMemo(() => {
    const query = searchQueryTrimmed;
    if (query.length < 1) return { recipes: [], products: [] };
    const words = query.match(/[а-яёa-z0-9]+/g) ?? [];
    const matches = (haystack: string) => {
      const text = haystack.toLowerCase();
      if (text.includes(query)) return true;
      return words.every((word) => text.includes(word));
    };
    return {
      recipes: recipes.filter((recipe) =>
        matches(`${recipe.title} ${categoryLabel(recipe.category)}`),
      ),
      products: products.filter((product) =>
        matches(`${product.name} ${product.category} ${product.shopChains.join(" ")}`),
      ),
    };
  }, [searchQueryTrimmed, recipes, products]);

  const itemsTotals = useMemo(() => {
    const total = { kcal: 0, kj: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 };
    for (const item of mealItems) {
      const nutrients = nutrientsForGrams(item.per100, item.grams);
      total.kcal += nutrients.kcal;
      total.kj += nutrients.kj;
      total.protein += nutrients.protein;
      total.fat += nutrients.fat;
      total.carbs += nutrients.carbs;
      total.fiber += nutrients.fiber;
    }
    return {
      kcal: Math.round(total.kcal * 10) / 10,
      kj: Math.round(total.kj * 10) / 10,
      protein: Math.round(total.protein * 10) / 10,
      fat: Math.round(total.fat * 10) / 10,
      carbs: Math.round(total.carbs * 10) / 10,
      fiber: Math.round(total.fiber * 10) / 10,
    };
  }, [mealItems]);

  const itemsCount = mealItems.length;

  const remaining = {
    kcal: Math.max(0, targets.kcal - totals.kcal),
    protein: Math.max(0, targets.protein - totals.protein),
    fiber: Math.max(0, targets.fiber - totals.fiber),
  };

  const timedEntries = entries
    .filter((entry) => entry.eatenAt)
    .sort((a, b) => (a.eatenAt ?? "").localeCompare(b.eatenAt ?? ""));
  const mealGroups = (() => {
    const groups: Array<{ key: string; time: string | null; entries: DiaryEntryView[] }> = [];
    for (const entry of entries) {
      const existing = groups.find((group) => group.key === entry.meal);
      if (existing) {
        existing.entries.push(entry);
        if (!existing.time && entry.eatenAt) existing.time = entry.eatenAt;
      } else {
        groups.push({ key: entry.meal, time: entry.eatenAt, entries: [entry] });
      }
    }
    const order = MEALS.map((item) => item.key as string);
    return groups.sort((a, b) => {
      const indexA = order.indexOf(a.key);
      const indexB = order.indexOf(b.key);
      if (indexA !== indexB) return (indexA === -1 ? 99 : indexA) - (indexB === -1 ? 99 : indexB);
      return (a.time ?? "").localeCompare(b.time ?? "");
    });
  })();

  const mealBalance = mealGroups.map((group) => {
    const groupKcal = group.entries.reduce((sum, entry) => sum + entry.kcal, 0);
    const groupProtein = group.entries.reduce((sum, entry) => sum + entry.protein, 0);
    const groupFiber = group.entries.reduce((sum, entry) => sum + entry.fiber, 0);
    return {
      key: group.key,
      label: mealLabel(group.key) === group.key ? group.key : mealLabel(group.key),
      emoji: mealEmoji(group.key),
      items: group.entries.length,
      kcal: groupKcal,
      protein: groupProtein,
      fiber: groupFiber,
    };
  });

  const shortGap = timedEntries.some((entry, index) => {
    if (index === 0) return false;
    const gap = minutes(entry.eatenAt) - minutes(timedEntries[index - 1].eatenAt);
    return gap > 0 && gap < 300;
  });

  const updateWater = async (delta: number) => {
    setWaterBusy(true);
    try {
      const response = await fetch("/api/water", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, delta }),
      });
      const data = (await response.json()) as { glasses?: number; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить.");
      setWaterCount(data.glasses ?? waterCount);
      setMessage(`Вода за день: ${data.glasses ?? 0} стаканов.`);
      router.refresh();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Ошибка сохранения.");
    } finally {
      setWaterBusy(false);
    }
  };

  const goToDate = (next: string) => {
    router.push(`/diary?date=${next}`);
  };

  const addRecipeItem = (recipe: DiaryRecipeOption) => {
    setMealItems((prev) => [
      ...prev,
      {
        key: `r-${recipe.id}-${Date.now()}`,
        kind: "recipe",
        id: recipe.id,
        title: recipe.title,
        emoji: recipe.emoji,
        badge: categoryLabel(recipe.category),
        per100: recipe.per100,
        grams: recipe.portionGrams,
        composition: recipe.composition,
      },
    ]);
    setSearchQuery("");
  };

  const addProductItem = (product: DiaryProductOption) => {
    setMealItems((prev) => [
      ...prev,
      {
        key: `p-${product.id}-${Date.now()}`,
        kind: "product",
        id: product.id,
        title: product.name,
        emoji: "🛒",
        badge: product.category,
        per100: product.per100,
        grams: 100,
        shopChains: product.shopChains,
      },
    ]);
    setSearchQuery("");
  };

  const updateItemGrams = (key: string, value: string) => {
    setMealItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, grams: Number(value.replace(",", ".")) || 0 } : item,
      ),
    );
  };

  const removeItem = (key: string) => {
    setMealItems((prev) => prev.filter((item) => item.key !== key));
  };

  const openModal = () => {
    setError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const resetModal = () => {
    setMealItems([]);
    setSearchQuery("");
    setMode("search");
    setMeal("lunch");
    setEatenAt("");
    setCustomMeal("");
    setManual({ title: "", grams: "", kcal: "", protein: "", fat: "", carbs: "", fiber: "" });
    setError(null);
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("add")) setIsModalOpen(true);
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isModalOpen]);

  const saveMeal = async () => {
    setBusy(true);
    setError(null);
    try {
      const mealValue = customMeal.trim() ? customMeal.trim() : meal;
      if (mode === "manual") {
        if (!manual.title.trim()) throw new Error("Укажите название блюда.");
        const payload = {
          entryDate: date,
          meal: mealValue,
          eatenAt: eatenAt || null,
          title: manual.title,
          recipeId: null,
          grams: Number(manual.grams.replace(",", ".")) || 0,
          kcal: Number(manual.kcal.replace(",", ".")) || 0,
          protein: Number(manual.protein.replace(",", ".")) || 0,
          fat: Number(manual.fat.replace(",", ".")) || 0,
          carbs: Number(manual.carbs.replace(",", ".")) || 0,
          fiber: Number(manual.fiber.replace(",", ".")) || 0,
        };
        const response = await fetch("/api/diary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Не удалось добавить запись.");
      } else {
        if (mealItems.length === 0) throw new Error("Добавьте хотя бы одно блюдо или продукт.");
        for (const item of mealItems) {
          if (!item.grams) throw new Error(`Укажите вес для «${item.title}».`);
          const nutrients = nutrientsForGrams(item.per100, item.grams);
          const response = await fetch("/api/diary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              entryDate: date,
              meal: mealValue,
              eatenAt: eatenAt || null,
              title: item.title,
              recipeId: item.kind === "recipe" ? item.id : null,
              grams: item.grams,
              kcal: nutrients.kcal,
              protein: nutrients.protein,
              fat: nutrients.fat,
              carbs: nutrients.carbs,
              fiber: nutrients.fiber,
            }),
          });
          const data = (await response.json()) as { error?: string };
          if (!response.ok) throw new Error(data.error ?? `Не удалось добавить «${item.title}».`);
        }
      }
      closeModal();
      resetModal();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Ошибка добавления.");
    } finally {
      setBusy(false);
    }
  };

  const removeEntry = async (id: number) => {
    setBusy(true);
    try {
      await fetch(`/api/diary/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-[22px] leading-tight text-ink">{relativeDayLabel(date)}</h1>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => goToDate(shiftISODate(date, -1))}
          className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface text-muted"
          aria-label="Предыдущий день"
        >
          ←
        </button>
        <input
          type="date"
          value={date}
          onChange={(event) => goToDate(event.target.value)}
          className="field flex-1 text-center text-[13px]"
        />
        <button
          type="button"
          onClick={() => goToDate(shiftISODate(date, 1))}
          className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface text-muted"
          aria-label="Следующий день"
        >
          →
        </button>
        {date !== todayISO() ? (
          <button
            type="button"
            onClick={() => goToDate(todayISO())}
            className="rounded-2xl bg-moss-soft px-3 py-2.5 text-[11.5px] font-semibold text-moss"
          >
            Сегодня
          </button>
        ) : null}
      </div>

      <section className="card p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Съедено за день
            </p>
            <p className="mt-1 font-display text-[30px] leading-none text-ink tabular">
              {fmt(totals.kcal)}
              <span className="ml-1 font-sans text-[12px] font-medium text-muted">
                / {fmt(targets.kcal)} ккал
              </span>
            </p>
          </div>
          <p className="text-right text-[11.5px] text-muted tabular">
            {fmt(totals.kj)} кДж
            <br />
            {Math.min(100, Math.round((totals.kcal / targets.kcal) * 100))}% нормы
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
          <MacroRow label="Белки" value={totals.protein} target={targets.protein} />
          <MacroRow label="Жиры" value={totals.fat} target={targets.fat} tone="gold" />
          <MacroRow label="Углеводы" value={totals.carbs} target={targets.carbs} tone="clay" />
          <MacroRow label="Клетчатка" value={totals.fiber} target={targets.fiber} tone="ocean" />
        </div>
        <button
          type="button"
          onClick={openModal}
          className="btn-primary mt-3 w-full"
        >
          + Добавить приём пищи
        </button>
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] text-ink">Режим и вода</h2>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
              Между приёмами пищи — 5–6 часов, вода между едой, а не во время (Законы здоровья; Основы здорового питания)
            </p>
          </div>
          <Badge tone={waterCount >= 8 ? "moss" : "line"}>{waterCount}/8 стаканов</Badge>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {[2, 4, 6, 8].map((value) => (
            <span
              key={value}
              className={`grid h-7 w-7 place-items-center rounded-lg text-[13px] ${
                waterCount >= value ? "bg-moss text-[#fdfbf4]" : "bg-[#f1ede2] text-[#9aa59a]"
              }`}
              aria-hidden
            >
              💧
            </span>
          ))}
          <span className="ml-1 text-[11px] text-muted">
            ≈ {Math.round(waterCount * 0.25 * 10) / 10} л чистой воды
          </span>
        </div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={waterBusy || waterCount <= 0}
            onClick={() => void updateWater(-1)}
            className="btn-ghost flex-1 py-2 text-[13px]"
          >
            − стакан
          </button>
          <button
            type="button"
            disabled={waterBusy}
            onClick={() => void updateWater(1)}
            className="btn-primary flex-1 py-2 text-[13px]"
          >
            + стакан
          </button>
        </div>
        {message && message.startsWith("Вода") ? (
          <p className="mt-1.5 text-[11.5px] text-moss">{message}</p>
        ) : null}
        <div className="mt-2.5 divide-y divide-line">
          {timedEntries.length === 0 ? (
            <p className="text-[11.5px] text-muted">
              Укажите время приёмов пищи — проверим интервалы и подскажем, если они слишком короткие.
            </p>
          ) : (
            timedEntries.map((entry, index) => {
              const gap = index > 0 ? minutes(entry.eatenAt) - minutes(timedEntries[index - 1].eatenAt) : null;
              return (
                <div key={entry.id} className="flex items-center justify-between gap-2 py-1.5">
                  <p className="min-w-0 truncate text-[11.5px] text-ink">
                    <span className="font-semibold tabular">{entry.eatenAt}</span> {entry.title}
                  </p>
                  <span
                    className={`shrink-0 text-[10.5px] font-semibold tabular ${
                      gap === null ? "text-muted" : gap >= 300 && gap <= 480 ? "text-moss" : "text-clay"
                    }`}
                  >
                    {gap === null ? "—" : `через ${Math.floor(gap / 60)} ч ${gap % 60} мин`}
                  </span>
                </div>
              );
            })
          )}
        </div>
        {shortGap ? (
          <p className="mt-2 rounded-xl bg-gold-soft/70 px-3 py-2 text-[11.5px] leading-snug text-[#6f5a25]">
            Интервал между приёмами меньше 5 часов. Пищеварительным органам нужен отдых — старайтесь
            держать 5–6 часов и обходиться без перекусов (Основы здорового питания).
          </p>
        ) : null}
      </section>

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#17231c]/45"
          role="dialog"
          aria-modal="true"
          aria-label="Новый приём пищи"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-[480px] flex-col rounded-t-[28px] bg-surface shadow-2xl">
            <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" aria-hidden />
            <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-2.5">
              <div className="min-w-0">
                <h2 className="font-display text-[17px] leading-tight text-ink">Новый приём пищи</h2>
                <p className="text-[10.5px] text-muted">Добавьте несколько блюд в один приём</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Закрыть"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1ede2] text-[15px] text-muted"
              >
                ✕
              </button>
            </div>

            <div className="mx-4 flex shrink-0 rounded-xl bg-[#f1ede2] p-0.5 text-[12px] font-semibold">
              {[
                { key: "search", label: "Блюда и продукты" },
                { key: "manual", label: "Вручную" },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setMode(option.key as "search" | "manual")}
                  className={`flex-1 rounded-[10px] px-3 py-2 transition-colors ${
                    mode === option.key ? "bg-surface text-ink shadow-sm" : "text-muted"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {mode === "search" ? (
                <>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[11.5px] font-semibold text-muted">Приём</span>
                      <select value={meal} onChange={(event) => setMeal(event.target.value)} className="field">
                        {MEALS.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.emoji} {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11.5px] font-semibold text-muted">
                        Время (по желанию)
                      </span>
                      <input
                        type="time"
                        value={eatenAt}
                        onChange={(event) => setEatenAt(event.target.value)}
                        className="field tabular"
                      />
                    </label>
                  </div>
                  <label className="mt-2 block">
                    <span className="mb-1 block text-[11.5px] font-semibold text-muted">
                      Свой приём пищи (необязательно)
                    </span>
                    <input
                      value={customMeal}
                      onChange={(event) => setCustomMeal(event.target.value)}
                      placeholder="Например: перекус после тренировки"
                      className="field"
                    />
                  </label>

                  <div className="relative mt-3">
                    <svg
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" className="pointer-events-none absolute left-3.5 top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-muted"
                      aria-hidden
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" />
                    </svg>
                    <input
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Поиск: суп, банан, творог, «Магнит»…"
                      className="field pl-10"
                      aria-label="Поиск блюда или продукта"
                      autoComplete="off"
                    />
                  </div>

                  {searchQueryTrimmed.length > 0 ? (
                    <div className="mt-2 max-h-[42vh] overflow-y-auto rounded-2xl border border-line bg-[#fbf8ee]">
                      {searchMatches.recipes.length + searchMatches.products.length === 0 ? (
                        <p className="px-3 py-3 text-[11.5px] leading-snug text-muted">
                          Ничего не найдено в каталоге. Попробуйте «суп», «творог», «банан» или название магазина. Если нужного продукта нет — используйте вкладку «Вручную».
                        </p>
                      ) : null}
                      {searchMatches.recipes.length > 0 ? (
                        <>
                          <p className="px-3 pt-2.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Рецепты
                          </p>
                          {searchMatches.recipes.map((recipe) => (
                            <button
                              key={recipe.id}
                              type="button"
                              onClick={() => addRecipeItem(recipe)}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-moss-soft/40"
                            >
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-moss-soft/60 text-[17px]">
                                <span aria-hidden>{recipe.emoji}</span>
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12.5px] font-semibold text-ink">{recipe.title}</span>
                                <span className="block truncate text-[10.5px] text-muted">
                                  Рецепт · {categoryLabel(recipe.category)} · {recipe.kcalPerServing} ккал/порц.
                                </span>
                              </span>
                              <span className="text-[16px] font-semibold text-moss" aria-hidden>+</span>
                            </button>
                          ))}
                        </>
                      ) : null}
                      {searchMatches.products.length > 0 ? (
                        <>
                          <p className="border-t border-line/70 px-3 pt-2.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Товары из магазинов
                          </p>
                          {searchMatches.products.map((product) => (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => addProductItem(product)}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-moss-soft/40"
                            >
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-soft/70 text-[15px]" aria-hidden>
                                🛒
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12.5px] font-semibold text-ink">{product.name}</span>
                                <span className="block truncate text-[10.5px] text-muted">
                                  {product.category} · {fmt(product.per100.kcal, 1)} ккал/100 г
                                  {product.shopChains.length > 0 ? ` · ${product.shopChains.slice(0, 3).join(" · ")}` : ""}
                                </span>
                              </span>
                              <span className="text-[16px] font-semibold text-moss" aria-hidden>+</span>
                            </button>
                          ))}
                        </>
                      ) : null}
                    </div>
                  ) : (
                    <div className="mt-2 rounded-2xl border border-line bg-[#fbf8ee] p-2.5">
                      <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                        Все блюда и продукты — добавить в приём
                      </p>
                      <div className="max-h-[34vh] overflow-y-auto flex flex-wrap gap-1.5 pr-1">
                        {quickRecipes.map((recipe) => (
                          <button
                            key={recipe.id}
                            type="button"
                            onClick={() => addRecipeItem(recipe)}
                            className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11.5px] font-medium text-ink transition-colors hover:border-moss hover:bg-moss-soft/40"
                          >
                            <span aria-hidden>{recipe.emoji}</span> {recipe.title}
                          </button>
                        ))}
                        {quickProducts.map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => addProductItem(product)}
                            className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11.5px] font-medium text-ink transition-colors hover:border-gold hover:bg-gold-soft/40"
                          >
                            <span aria-hidden>🛒</span> {product.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {mealItems.length > 0 ? (
                    <div className="mt-3">
                      <p className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                        В приём · {itemsCount} {pluralItems(itemsCount)}
                      </p>
                      <div className="space-y-2">
                        {mealItems.map((item) => {
                          const itemNutrients = nutrientsForGrams(item.per100, item.grams);
                          return (
                            <div key={item.key} className="rounded-2xl border border-line bg-[#faf8ee] p-2.5">
                              <div className="flex items-start gap-2.5">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-moss-soft/60 text-[17px]" aria-hidden>
                                  {item.emoji}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[12.5px] font-semibold text-ink">{item.title}</p>
                                  <p className="truncate text-[10px] text-muted">
                                    {item.kind === "recipe" ? `Рецепт · ${item.badge}` : `Товар · ${item.badge}`}
                                    {item.kind === "product" && item.shopChains?.length ? ` · ${item.shopChains.slice(0, 3).join(" · ")}` : ""}
                                  </p>
                                  {item.kind === "recipe" && item.composition?.length ? (
                                    <p className="mt-0.5 truncate text-[10px] text-muted/80">
                                      {item.composition.slice(0, 3).map((c) => `${c.name} ${c.grams} г`).join(" · ")}
                                    </p>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.key)}
                                  aria-label="Убрать из приёма"
                                  className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px] text-muted transition-colors hover:bg-[#f1ede2]"
                                >
                                  ×
                                </button>
                              </div>
                              <div className="mt-2 flex items-center gap-2">
                                <label className="flex items-center gap-1.5">
                                  <input
                                    value={item.grams > 0 ? String(item.grams) : ""}
                                    onChange={(event) => updateItemGrams(item.key, event.target.value)}
                                    inputMode="decimal"
                                    placeholder="0"
                                    aria-label="Вес, г"
                                    className="field w-24 py-1.5 text-[13px] tabular"
                                  />
                                  <span className="text-[11px] text-muted">г</span>
                                </label>
                                <span className="ml-auto text-[11.5px] font-semibold text-moss tabular">
                                  {fmt(itemNutrients.kcal)} ккал · Б {fmt(itemNutrients.protein, 1)} · Ж {fmt(itemNutrients.fat, 1)} · У{" "}
                                  {fmt(itemNutrients.carbs, 1)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {mealItems.length > 0 ? (
                    <p className="mt-3 rounded-2xl bg-moss-soft/60 px-3 py-2.5 text-[13px] font-semibold text-[#3f5a48] tabular">
                      {fmt(itemsTotals.kcal)} ккал · {fmt(itemsTotals.kj)} кДж · Б {fmt(itemsTotals.protein, 1)} · Ж{" "}
                      {fmt(itemsTotals.fat, 1)} · У {fmt(itemsTotals.carbs, 1)} · Кл {fmt(itemsTotals.fiber, 1)}
                    </p>
                  ) : (
                    <p className="mt-2 text-[10.5px] leading-snug text-muted">
                      Выберите блюда и продукты — приём может состоять из нескольких. Вес каждого блюда можно менять ниже.
                    </p>
                  )}
                </>
              ) : (
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <label className="col-span-2 block">
                    <span className="mb-1 block text-[11.5px] font-semibold text-muted">Название</span>
                    <input
                      value={manual.title}
                      onChange={(event) => setManual({ ...manual, title: event.target.value })}
                      className="field"
                      placeholder="Например, творог с яблоком"
                    />
                  </label>
                  <label className="col-span-2 block">
                    <span className="mb-1 block text-[11.5px] font-semibold text-muted">Приём</span>
                    <select value={meal} onChange={(event) => setMeal(event.target.value)} className="field">
                      {MEALS.map((item) => (
                        <option key={item.key} value={item.key}>
                          {item.emoji} {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {[
                    { key: "grams", label: "Вес, г" },
                    { key: "kcal", label: "Ккал" },
                    { key: "protein", label: "Белки, г" },
                    { key: "fat", label: "Жиры, г" },
                    { key: "carbs", label: "Углеводы, г" },
                    { key: "fiber", label: "Клетчатка, г" },
                  ].map((field) => (
                    <label key={field.key} className="block">
                      <span className="mb-1 block text-[11.5px] font-semibold text-muted">{field.label}</span>
                      <input
                        value={manual[field.key as keyof typeof manual]}
                        onChange={(event) => setManual({ ...manual, [field.key]: event.target.value })}
                        inputMode="decimal"
                        className="field tabular"
                      />
                    </label>
                  ))}
                  <label className="col-span-2 block">
                    <span className="mb-1 block text-[11.5px] font-semibold text-muted">Время (по желанию)</span>
                    <input
                      type="time"
                      value={eatenAt}
                      onChange={(event) => setEatenAt(event.target.value)}
                      className="field tabular"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-line bg-surface p-3">
              {error ? (
                <p className="mb-2 rounded-xl bg-[#fbe3dd] px-3 py-2 text-[12px] text-[#a03d24]">{error}</p>
              ) : null}
              <button
                type="button"
                onClick={() => void saveMeal()}
                disabled={busy}
                className="btn-primary w-full"
              >
                {busy ? "Сохраняем…" : mode === "search" && itemsCount > 1 ? `Записать ${itemsCount} блюда в дневник` : "Записать в дневник"}
              </button>
            </div>
          </div>
        </div>
      ) : null}



      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] text-ink">Приёмы пищи</h2>
          <span className="text-[11px] text-muted">
            {entries.length} записей · {mealGroups.length} приёмов
          </span>
        </div>
        {mealGroups.length === 0 ? (
          <p className="text-[11.5px] text-muted">Пока ничего не записано.</p>
        ) : null}
        {mealGroups.map((group) => {
          const groupEntries = group.entries;
          const groupKcal = groupEntries.reduce((acc, entry) => acc + entry.kcal, 0);
          return (
            <div key={group.key} className="card p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-[15.5px] text-ink">
                  <span aria-hidden>{mealEmoji(group.key)}</span>
                  {mealLabel(group.key) === group.key ? group.key : mealLabel(group.key)}
                  {group.time ? (
                    <span className="text-[11px] font-normal text-muted tabular">{group.time}</span>
                  ) : null}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] text-muted tabular">{fmt(groupKcal)} ккал</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMeal(group.key);
                      setEatenAt(group.time ?? "");
                      setMealItems([]);
                      setSearchQuery("");
                      openModal();
                    }}
                    className="grid h-6 w-6 place-items-center rounded-lg bg-moss-soft text-[13px] font-semibold text-moss"
                    aria-label="Добавить в этот приём"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="mt-1 divide-y divide-line">
                {groupEntries.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-ink">
                        {entry.eatenAt ? (
                          <span className="mr-1.5 text-[11px] font-semibold text-moss tabular">
                            {entry.eatenAt}
                          </span>
                        ) : null}
                        {entry.title}
                      </p>
                      <p className="text-[10.5px] text-muted tabular">
                        {fmt(entry.grams)} г · Б {fmt(entry.protein, 1)} · Ж {fmt(entry.fat, 1)} · У{" "}
                        {fmt(entry.carbs, 1)} · Кл {fmt(entry.fiber, 1)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] font-semibold text-ink tabular">
                      {fmt(entry.kcal)} ккал
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeEntry(entry.id)}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[13px] text-muted"
                      aria-label="Удалить запись"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setMealItems([]);
            setSearchQuery("");
            openModal();
          }}
          className="btn-ghost w-full py-2.5 text-[12.5px]"
        >
          + Добавить ещё приём пищи или перекус
        </button>
      </section>

      {entries.length === 0 ? (
        <EmptyState
          title="Дневник пока пуст"
          text="Добавьте первый приём пищи из рецепта или вручную — и получите рекомендации по белкам, жирам, клетчатке и режиму питания по Духу пророчества."
          action={
            <Link href="/recipes" className="btn-primary">
              Подобрать блюдо
            </Link>
          }
        />
      ) : null}

      <section className="rounded-[24px] border border-line bg-[#f2eee0] p-4">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-gold-soft text-[13px]">📖</span>
          <h2 className="font-display text-[17px] text-ink">По Духу пророчества</h2>
        </div>
        <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
          Богатые советы из Духа пророчества — короткая выдержка и точки зрения. Подробный контекст откроется кнопкой.
        </p>
        <button
          type="button"
          onClick={() => setShowProCounsel((value) => !value)}
          aria-expanded={showProCounsel}
          className="btn-ghost mt-2.5 w-full text-[12.5px]"
        >
          {showProCounsel ? "Скрыть подробности" : "По Духу пророчества — подробнее →"}
        </button>
        {showProCounsel ? (
          <div className="mt-3 border-t border-[#e6decb] pt-3">
            {quote ? (
              <blockquote className="rounded-2xl border border-[#e6decb] bg-[#fffdf6] px-3 py-2">
                <p className="font-display text-[13px] leading-snug text-ink">«{quote.text}»</p>
                <p className="mt-1 text-[10px] text-muted">
                  <a
                    href={quote.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-dotted"
                  >
                    {quote.sourceLabel}
                  </a>
                </p>
              </blockquote>
            ) : null}
            <ul className="mt-2 space-y-1.5">
              {counsels.map((item, index) => (
                <li key={index} className="flex gap-2 text-[12px] leading-relaxed text-[#5b5340]">
                  <span aria-hidden className="text-[#8a6820]">
                    {index + 1}.
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/principles" className="mt-2 inline-block text-[12px] font-semibold text-moss">
              Все принципы здоровья →
            </Link>
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <h2 className="font-display text-[18px] text-ink">Рекомендации по питанию</h2>
        <div className="mt-2.5 rounded-2xl border border-line bg-[#faf8ee] p-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted">
            Баланс приёмов · блюд за раз
          </p>
          {mealBalance.length === 0 ? (
            <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
              Приёмы будут показаны здесь, как только вы добавите блюда — и рекомендации учтут состав каждого приёма.
            </p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {mealBalance.map((mealBalanceItem) => (
                <div
                  key={mealBalanceItem.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-surface px-2.5 py-2"
                >
                  <span className="min-w-0 truncate text-[11.5px] text-ink">
                    <span aria-hidden>{mealBalanceItem.emoji}</span> {mealBalanceItem.label} ·{" "}
                    {mealBalanceItem.items} {pluralItems(mealBalanceItem.items)}
                  </span>
                  <span className="shrink-0 text-[10.5px] text-muted tabular">
                    {fmt(mealBalanceItem.kcal)} ккал · Б {fmt(mealBalanceItem.protein)} г · Кл {fmt(mealBalanceItem.fiber)} г
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 rounded-xl bg-moss-soft/60 px-2.5 py-2 text-[11px] leading-snug text-[#3f5a48]">
            Осталось на сегодня: {fmt(remaining.kcal)} ккал · Б {fmt(remaining.protein)} г · Кл {fmt(remaining.fiber)} г.
            Добавьте блюда, которые закроют этот остаток и доведут приёмы до равного баланса.
          </p>
        </div>
        <ul className="mt-2.5 space-y-1.5">
          {advice.map((item, index) => (
            <li key={index} className="flex gap-2 text-[12.5px] leading-snug text-[#3d4a41]">
              <span aria-hidden className="text-moss">
                •
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-2">
          {recommendations.map((item) => {
            const accent = accentOf(item.accent);
            return (
              <Link
                key={item.slug}
                href={`/recipes/${item.slug}`}
                className="flex items-center gap-2.5 rounded-2xl border border-line bg-[#fdfbf5] p-2.5"
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${accent.tile} text-[17px]`}
                >
                  {item.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{item.title}</span>
                  <span className="block truncate text-[10.5px] text-muted">
                    {categoryLabel(item.category)} · {item.reason}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[10.5px] text-muted tabular">
                  {item.kcal} ккал
                  <br />
                  Б {item.protein} · Кл {item.fiber}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
