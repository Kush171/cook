"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, EmptyState, KosherNote } from "@/components/ui";
import { INGREDIENT_CATEGORIES, accentOf, categoryLabel, deviceLabel } from "@/lib/constants";
import type { IngredientLite } from "@/lib/nutrition";
import type { PantryMatch } from "@/lib/pantry";
import { fmt } from "@/lib/nutrition";
import { photoForRecipe } from "@/lib/photos";
import type { RecipeFull } from "@/lib/nutrition";

type Props = {
  ingredients: IngredientLite[];
  pantry: number[];
  matches: PantryMatch[];
  recipesById: Record<number, Pick<RecipeFull, "category" | "kind" | "items" | "slug" | "title" | "emoji">>;
};

export default function PantryClient({ ingredients, pantry, matches, recipesById }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<number[]>(pantry);
  const [query, setQuery] = useState("");
  const [openCategory, setOpenCategory] = useState<string>("Все");
  const [busy, setBusy] = useState(false);
  const [onlyReady, setOnlyReady] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const available = ingredients.filter((ingredient) => ingredient.kosherStatus === "clean");
  const categories = ["Все", ...INGREDIENT_CATEGORIES.filter((category) =>
    available.some((ingredient) => ingredient.category === category),
  )];
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return available.filter((ingredient) => {
      if (openCategory !== "Все" && ingredient.category !== openCategory) return false;
      if (!q) return true;
      return ingredient.name.toLowerCase().includes(q);
    });
  }, [available, openCategory, query]);

  const readyMatches = matches.filter((match) => match.canCookNow);
  const nearMatches = matches.filter((match) => match.missing.length > 0);
  const shown = onlyReady ? readyMatches : matches;

  const persist = async (ids: number[]) => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/pantry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addMany: ids }),
      });
      if (!response.ok) throw new Error("Не удалось сохранить список.");
      setMessage("Список сохранён — подборка обновлена.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка сохранения.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (ingredient: IngredientLite) => {
    const next = selected.includes(ingredient.id)
      ? selected.filter((id) => id !== ingredient.id)
      : [...selected, ingredient.id];
    setSelected(next);
    await persist([ingredient.id]);
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-[22px] leading-tight text-ink">Из того, что есть</h1>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] text-ink">У меня есть</h2>
          <Badge tone="moss">{selected.length} продуктов</Badge>
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Найти продукт: морковь, фарш, кефир…"
          className="field mt-2"
          aria-label="Поиск продукта"
        />
        <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setOpenCategory(category)}
              className={`chip shrink-0 px-2.5 py-1.5 text-[11.5px] ${
                openCategory === category ? "chip-active" : ""
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="mt-2 grid max-h-64 grid-cols-1 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
          {visible.map((ingredient) => {
            const active = selected.includes(ingredient.id);
            return (
              <button
                key={ingredient.id}
                type="button"
                onClick={() => void toggle(ingredient)}
                disabled={busy}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active ? "border-moss bg-moss-soft/70" : "border-line bg-[#fdfbf5]"
                }`}
              >
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{ingredient.name}</span>
                <span className={`shrink-0 text-[13px] ${active ? "text-moss" : "text-[#c3c9bd]"}`}>
                  {active ? "✓" : "+"}
                </span>
              </button>
            );
          })}
        </div>
        {message ? <p className="mt-2 text-[11.5px] text-moss">{message}</p> : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void persist(visible.map((ingredient) => ingredient.id))}
            className="btn-ghost py-2 text-[11.5px]"
          >
            Отметить всё в категории
          </button>
          <Link href="/shops" className="btn-ghost py-2 text-[11.5px]">
            Докупить продукты
          </Link>
        </div>
      </section>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOnlyReady((value) => !value)}
          className={`chip ${onlyReady ? "chip-active" : ""}`}
        >
          Можно почти готовить · {readyMatches.length}
        </button>
        <span className="text-[11.5px] text-muted">
          не хватает 1–2 продуктов: {nearMatches.filter((m) => m.missing.length <= 2).length}
        </span>
      </div>

      {selected.length === 0 ? (
        <EmptyState
          title="Отметьте продукты"
          text="Выберите то, что есть на кухне. Подборка покажет блюда по совпадению, готовые варианты и список недостающего."
          action={
            <Link href="/recipes" className="btn-primary">
              Смотреть все рецепты
            </Link>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          title="Готовых совпадений пока нет"
          text="Попробуйте снять фильтр «Можно готовить сейчас» — покажем блюда, где не хватает одного-двух продуктов."
          action={
            <button type="button" onClick={() => setOnlyReady(false)} className="btn-primary">
              Показать все совпадения
            </button>
          }
        />
      ) : (
        <section className="space-y-2.5">
          {shown.map((match) => {
            const accent = accentOf(match.accent);
            return (
              <div key={match.slug} className="card p-3.5">
                <div className="flex gap-3">
                  <Link
                    href={`/recipes/${match.slug}`}
                    className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[18px] bg-[#e7e4d8]"
                  >
                    {recipesById[match.recipeId] ? (
                      <img
                        src={photoForRecipe(recipesById[match.recipeId])}
                        alt={`${match.title} — фотография блюда`}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                    <span className="absolute bottom-1 left-1 grid h-6 w-6 place-items-center rounded-md bg-black/40 text-[12px] text-white backdrop-blur-sm">
                      {match.emoji}
                    </span>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/recipes/${match.slug}`}
                      className="block font-display text-[15.5px] leading-snug text-ink"
                    >
                      {match.title}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {categoryLabel(match.category)} · {match.minutes} мин ·{" "}
                      {match.deviceLabels.map((device) => deviceLabel(device)).join(", ")}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone={match.missing.length === 0 ? "moss" : "gold"}>
                        есть {match.haveCount} из {match.totalCount} · {match.coverage}%
                      </Badge>
                      <Badge tone="line">{match.calories} ккал/порц.</Badge>
                      <Badge tone="line">принципы {match.principleScore}</Badge>
                      {match.canCookNow ? <Badge tone="moss">можно готовить</Badge> : null}
                    </div>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#eee9dc]">
                  <div
                    className="h-full rounded-full bg-moss"
                    style={{ width: `${match.coverage}%` }}
                  />
                </div>
                {match.missing.length > 0 ? (
                  <div className="mt-2 rounded-2xl bg-gold-soft/60 px-3 py-2">
                    <p className="text-[11px] font-semibold text-[#6f5a25]">
                      Докупить на 1 порцию:
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#6f5a25]">
                      {match.missing
                        .map(
                          (item) =>
                            `${item.name} — ${fmt(item.needGrams)} ${item.unit === "ml" ? "мл" : "г"}`,
                        )
                        .join("; ")}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-moss">
                    Все продукты есть. Проверьте соль, воду и специи — они обычно найдутся дома.
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Link
                    href={`/recipes/${match.slug}`}
                    className="rounded-xl bg-moss px-2.5 py-1.5 text-[11px] font-semibold text-[#fdfbf4]"
                  >
                    Открыть рецепт
                  </Link>
                  {match.missing.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => void persist(match.missing.map((item) => item.ingredientId))}
                      className="rounded-xl border border-line px-2.5 py-1.5 text-[11px] font-semibold text-moss"
                    >
                      Отметить недостающее
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <KosherNote text="Подбор учитывает библейский принцип питания: продукты, которые не употребляются, в списке отсутствуют. Приоритет у растительных блюд и рецептов с высоким баллом принципов." />
    </div>
  );
}
