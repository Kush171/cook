"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, EmptyState } from "@/components/ui";
import { CATEGORIES, DEVICES, accentOf, categoryLabel, deviceLabel } from "@/lib/constants";
import { fmt } from "@/lib/nutrition";
import type { RecipeCard } from "@/lib/cards";

type Props = {
  recipes: RecipeCard[];
  initialCategory?: string;
  initialDevice?: string;
};

export default function RecipeCatalog({ recipes, initialCategory = "all", initialDevice = "all" }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [device, setDevice] = useState(initialDevice);
  const [mineOnly, setMineOnly] = useState(false);
  const [plantOnly, setPlantOnly] = useState(false);
  const [drinksOnly, setDrinksOnly] = useState(false);
  const [myKitchenOnly, setMyKitchenOnly] = useState(false);

  const filtered = useMemo(() => {
    const stem = (value: string) => (value.length <= 2 ? null : value.slice(0, 4));
    const qWords: string[] = query.trim().toLowerCase().match(/[а-яёa-z0-9]+/g) ?? [];
    const matchesQuery = (recipe: RecipeCard) => {
      if (qWords.length === 0) return true;
      const words: string[] = `${recipe.title} ${recipe.subtitle} ${recipe.ingredientNames}`
        .toLowerCase()
        .match(/[а-яёa-z0-9]+/g) ?? [];
      return qWords.every((word) => {
        if (word.length <= 2) return words.includes(word);
        const core = stem(word)!;
        return words.some((token) => token.slice(0, 4) === core);
      });
    };
    return recipes.filter((recipe) => {
      if (category === "breakfast" && !recipe.isBreakfast) return false;
      if (category !== "all" && category !== "breakfast" && recipe.category !== category) return false;
      if (device !== "all" && !recipe.devices.includes(device)) return false;
      if (mineOnly && !recipe.isCustom) return false;
      if (plantOnly && !recipe.plantBased) return false;
      if (drinksOnly && recipe.kind !== "smoothie") return false;
      if (myKitchenOnly && recipe.equipmentFit < 70) return false;
      return matchesQuery(recipe);
    }).sort((a, b) => b.equipmentFit - a.equipmentFit || a.title.localeCompare(b.title, "ru"));
    // qWords derive from `query`; stable thanks to the match/stem logic above
  }, [recipes, query, category, device, mineOnly, plantOnly, drinksOnly, myKitchenOnly]);

  return (
    <div>
      <div className="relative">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по блюду или ингредиенту"
          className="field field-with-icon"
          aria-label="Поиск рецептов"
        />
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" strokeLinecap="round" />
        </svg>
      </div>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`chip shrink-0 ${category === "all" ? "chip-active" : ""}`}
        >
          Все блюда
        </button>
        {CATEGORIES.filter((item) => item.key !== "breakfast").map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setCategory(item.key)}
            className={`chip shrink-0 ${category === item.key ? "chip-active" : ""}`}
          >
            <span aria-hidden>{item.emoji}</span>
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPlantOnly((value) => !value)}
          className={`chip shrink-0 ${plantOnly ? "chip-active" : ""}`}
        >
          🌿 Растительное
        </button>
        <button
          type="button"
          onClick={() => setDrinksOnly((value) => !value)}
          className={`chip shrink-0 ${drinksOnly ? "chip-active" : ""}`}
        >
          🥤 Смузи
        </button>
        <button
          type="button"
          onClick={() => setCategory(category === "breakfast" ? "all" : "breakfast")}
          className={`chip shrink-0 ${category === "breakfast" ? "chip-active" : ""}`}
        >
          🌅 Завтраки
        </button>
        <button
          type="button"
          onClick={() => setMineOnly((value) => !value)}
          className={`chip shrink-0 ${mineOnly ? "chip-active" : ""}`}
        >
          ★ Мои
        </button>
      </div>

      <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => setDevice("all")}
          className={`chip shrink-0 ${device === "all" ? "chip-active" : ""}`}
        >
          Любая техника
        </button>
        {DEVICES.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setDevice(item.key)}
            className={`chip shrink-0 ${device === item.key ? "chip-active" : ""}`}
          >
            <span aria-hidden>{item.emoji}</span>
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMyKitchenOnly((value) => !value)}
          className={`chip shrink-0 ${myKitchenOnly ? "chip-active" : ""}`}
        >
          🧰 Под мою кухню
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-[12.5px] text-muted">
          Найдено <span className="font-semibold text-ink">{filtered.length}</span> из {recipes.length}
        </p>
        <Link href="/recipes/new" className="text-[12.5px] font-semibold text-moss">
          + Свой рецепт
        </Link>
      </div>

      <div className="mt-3 space-y-3">
        {filtered.length === 0 ? (
          <EmptyState
            title="Ничего не нашлось"
            text="Попробуйте другой ингредиент или создайте собственный рецепт — он появится в этом списке."
            action={
              <Link href="/recipes/new" className="btn-primary">
                Создать рецепт
              </Link>
            }
          />
        ) : (
          filtered.map((recipe) => {
            const accent = accentOf(recipe.accent);
            return (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.slug}`}
                className="card block overflow-hidden p-0 transition-transform active:scale-[0.995]"
              >
                <div className="flex gap-3 p-3">
                  <div className="relative h-[98px] w-[98px] shrink-0 overflow-hidden rounded-[18px] bg-[#e7e4d8] shadow-sm">
                    <img
                      src={recipe.photo}
                      alt={`${recipe.title} — фотография блюда`}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-1.5 left-1.5 grid h-7 w-7 place-items-center rounded-lg bg-black/40 text-[15px] text-white backdrop-blur-sm">
                      {recipe.emoji}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-[16.5px] leading-snug text-ink">
                        {recipe.title}
                      </h3>
                      {recipe.plantBased ? (
                        <span className="shrink-0 rounded-full bg-moss-soft px-2 py-0.5 text-[9.5px] font-semibold text-moss">
                          растительное
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted">
                      {recipe.subtitle}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone="moss">{fmt(recipe.kcal)} ккал/порц.</Badge>
                      <Badge tone="line">Б {recipe.protein} · Ж {recipe.fat} · У {recipe.carbs}</Badge>
                      <Badge tone={recipe.principleScore >= 80 ? "moss" : "gold"}>
                        принципы {recipe.principleScore}/100
                      </Badge>
                      <Badge tone={recipe.equipmentFit >= 75 ? "moss" : "line"}>
                        🧰 кухня {recipe.equipmentFit}%
                      </Badge>
                      {recipe.isBreakfast ? <Badge tone="gold">завтрак</Badge> : null}
                      {recipe.kind === "smoothie" ? <Badge tone="moss">смузи</Badge> : null}
                      {recipe.isCustom ? <Badge tone="gold">мой</Badge> : null}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-[#fbf8f0] px-3.5 py-2 text-[11.5px] text-muted">
                  <span>{categoryLabel(recipe.category)}</span>
                  <span aria-hidden>·</span>
                  <span>{recipe.prepMinutes + recipe.cookMinutes} мин</span>
                  {recipe.baseVolumeMl ? (
                    <>
                      <span aria-hidden>·</span>
                      <span>{(recipe.baseVolumeMl / 1000).toFixed(1).replace(".", ",")} л</span>
                    </>
                  ) : null}
                  <span aria-hidden>·</span>
                  <span className="truncate">
                    {recipe.devices.map((key) => deviceLabel(key)).join(" / ")}
                  </span>
                  <span aria-hidden>·</span>
                  <span className="text-[#4d6a54]">клетчатка {recipe.fiber} г</span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
