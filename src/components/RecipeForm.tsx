"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { KosherNote } from "@/components/ui";
import {
  ACCENTS,
  CATEGORIES,
  DEVICES,
  INGREDIENT_CATEGORIES,
  accentOf,
} from "@/lib/constants";
import { validateRecipeKosher } from "@/lib/kashrut";
import { computeRecipe, fmt } from "@/lib/nutrition";
import { evaluateRecipePrinciples } from "@/lib/white";
import type { IngredientLite, RecipeFull } from "@/lib/nutrition";



const categoryEmoji = (key: string) => CATEGORIES.find((item) => item.key === key)?.emoji ?? "🍽️";

type Row = { key: string; ingredientId: string; amountG: string; note: string };

type Props = {
  ingredients: IngredientLite[];
  recipe?: RecipeFull;
  defaultVolume: number;
};

const newRow = (): Row => ({
  key: Math.random().toString(36).slice(2),
  ingredientId: "",
  amountG: "",
  note: "",
});

const toNumber = (value: string, fallback = 0) => {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : fallback;
};

export default function RecipeForm({ ingredients, recipe, defaultVolume }: Props) {
  const router = useRouter();
  const [available, setAvailable] = useState<IngredientLite[]>(ingredients);
  const [title, setTitle] = useState(recipe?.title ?? "");
  const [subtitle, setSubtitle] = useState(recipe?.subtitle ?? "");
  const [category, setCategory] = useState(recipe?.category ?? "second");
  const [devices, setDevices] = useState<string[]>(recipe?.devices ?? ["pot"]);
  const [kind, setKind] = useState(recipe?.kind ?? "dish");
  const [baseVolume, setBaseVolume] = useState(
    recipe?.baseVolumeMl ? String(recipe.baseVolumeMl) : String(defaultVolume),
  );
  const [servings, setServings] = useState(String(recipe?.baseServings ?? 4));
  const [prepMinutes, setPrepMinutes] = useState(String(recipe?.prepMinutes ?? 15));
  const [cookMinutes, setCookMinutes] = useState(String(recipe?.cookMinutes ?? 30));
  const [pieces, setPieces] = useState(
    recipe?.piecesPerBatch ? String(recipe.piecesPerBatch) : "10",
  );
  const [pieceWeight, setPieceWeight] = useState(
    recipe?.pieceWeightG ? String(recipe.pieceWeightG) : "65",
  );
  const [steps, setSteps] = useState((recipe?.steps ?? []).join("\n"));
  const [tips, setTips] = useState(recipe?.tips ?? "");
  const [accent, setAccent] = useState(recipe?.accent ?? "moss");
  const emoji = categoryEmoji(category);
  const [rows, setRows] = useState<Row[]>(
    recipe
      ? recipe.items.map((item) => ({
          key: Math.random().toString(36).slice(2),
          ingredientId: String(item.ingredient.id),
          amountG: String(item.amountG),
          note: item.note ?? "",
        }))
      : [newRow(), newRow(), newRow()],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [violations, setViolations] = useState<Array<{ source: string; reason: string }>>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const [custom, setCustom] = useState({
    name: "",
    category: "Овощи",
    kcal: "",
    protein: "",
    fat: "",
    carbs: "",
    fiber: "",
    pieceWeightG: "",
  });
  const [customBusy, setCustomBusy] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const ingredientMap = useMemo(
    () => new Map(available.map((ingredient) => [ingredient.id, ingredient])),
    [available],
  );

  const chosenIngredients = rows
    .map((row) => ({ row, ingredient: ingredientMap.get(Number(row.ingredientId)) }))
    .filter((entry): entry is { row: Row; ingredient: IngredientLite } => Boolean(entry.ingredient));

  const composition = chosenIngredients.map((entry) => ({
    amountG: toNumber(entry.row.amountG),
    note: entry.row.note || null,
    ingredient: entry.ingredient,
  }));
  const draftRecipe: RecipeFull = {
    id: recipe?.id ?? 0,
    slug: recipe?.slug ?? "draft",
    title: title || "Новый рецепт",
    subtitle,
    category,
    devices,
    baseVolumeMl: kind === "cutlets" ? null : toNumber(baseVolume) || null,
    baseServings: toNumber(servings, 4),
    prepMinutes: toNumber(prepMinutes),
    cookMinutes: toNumber(cookMinutes),
    kind,
    equipment: recipe?.equipment ?? [],
    piecesPerBatch: kind === "dish" ? null : toNumber(pieces) || null,
    pieceWeightG: kind === "dish" ? null : toNumber(pieceWeight) || null,
    steps: steps.split("\n").filter(Boolean),
    tips,
    emoji,
    accent,
    isCustom: recipe?.isCustom ?? true,
    items: composition,
  };
  const preview = computeRecipe(draftRecipe, null);
  const principlesPreview = useMemo(() => evaluateRecipePrinciples(draftRecipe), [draftRecipe]);

  const kashrut = useMemo(
    () =>
      validateRecipeKosher({
        title,
        ingredientNames: chosenIngredients.map((entry) => entry.ingredient.name),
        steps: steps.split("\n").filter(Boolean),
      }),
    [title, chosenIngredients, steps],
  );

  const toggleDevice = (key: string) => {
    setDevices((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const addRow = () => setRows((current) => [...current, newRow()]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setViolations([]);
    setWarnings([]);
    if (!kashrut.ok) {
      setError("Исправьте состав: в нём есть продукт, который не употребляется (Лев. 11).");
      setViolations(
        kashrut.violations.map((item) => ({ source: item.source, reason: item.reason })),
      );
      return;
    }
    const payload = {
      title,
      subtitle,
      category,
      devices,
      kind,
      baseVolumeMl: kind === "cutlets" ? null : toNumber(baseVolume) || null,
      baseServings: toNumber(servings, 4),
      prepMinutes: toNumber(prepMinutes),
      cookMinutes: toNumber(cookMinutes),
      piecesPerBatch: kind === "dish" ? null : toNumber(pieces) || null,
      pieceWeightG: kind === "dish" ? null : toNumber(pieceWeight) || null,
      steps: steps.split("\n").map((step) => step.trim()).filter(Boolean),
      tips,
      emoji,
      accent,
      isCustom: recipe?.isCustom ?? true,
      items: chosenIngredients
        .filter((entry) => toNumber(entry.row.amountG) > 0)
        .map((entry) => ({
          ingredientId: entry.ingredient.id,
          amountG: toNumber(entry.row.amountG),
          note: entry.row.note,
        })),
    };
    setBusy(true);
    try {
      const response = await fetch(recipe ? `/api/recipes/${recipe.id}` : "/api/recipes", {
        method: recipe ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        error?: string;
        slug?: string;
        violations?: Array<{ source: string; reason: string }>;
        warnings?: string[];
      };
      if (!response.ok) {
        setError(data.error ?? "Не удалось сохранить рецепт.");
        setViolations(data.violations ?? []);
        setWarnings(data.warnings ?? []);
        return;
      }
      router.push(`/recipes/${data.slug ?? recipe?.slug}`);
      router.refresh();
    } catch {
      setError("Сервер недоступен. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  const createIngredient = async () => {
    setCustomError(null);
    setCustomBusy(true);
    try {
      const response = await fetch("/api/ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: custom.name,
          category: custom.category,
          kcal: toNumber(custom.kcal),
          protein: toNumber(custom.protein),
          fat: toNumber(custom.fat),
          carbs: toNumber(custom.carbs),
          fiber: toNumber(custom.fiber),
          pieceWeightG: toNumber(custom.pieceWeightG) || null,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        ingredient?: IngredientLite;
      };
      if (!response.ok || !data.ingredient) {
        setCustomError(data.error ?? "Не удалось добавить ингредиент.");
        return;
      }
      const ingredient = data.ingredient;
      setAvailable((current) => [...current, ingredient]);
      setRows((current) => [
        ...current,
        { key: Math.random().toString(36).slice(2), ingredientId: String(ingredient.id), amountG: "", note: "" },
      ]);
      setCustom({
        name: "",
        category: "Овощи",
        kcal: "",
        protein: "",
        fat: "",
        carbs: "",
        fiber: "",
        pieceWeightG: "",
      });
      setShowCustom(false);
    } catch {
      setCustomError("Сервер недоступен.");
    } finally {
      setCustomBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card space-y-2.5 p-4">
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">Название блюда</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="field"
            placeholder="Например, куриные котлеты с кабачком"
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">Короткое описание</span>
          <input
            value={subtitle}
            onChange={(event) => setSubtitle(event.target.value)}
            className="field"
            placeholder="Чем блюдо хорошо и для кого"
          />
        </label>
        <div>
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">Категория</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCategory(item.key)}
                className={`chip ${category === item.key ? "chip-active" : ""}`}
              >
                <span aria-hidden>{item.emoji}</span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">
            На чём готовим (можно несколько)
          </span>
          <div className="flex flex-wrap gap-2">
            {DEVICES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleDevice(item.key)}
                className={`chip ${devices.includes(item.key) ? "chip-active" : ""}`}
              >
                <span aria-hidden>{item.emoji}</span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">Тип расчёта</span>
          <div className="flex flex-wrap gap-2">
            {[
              { key: "dish", label: "Блюдо по объёму" },
              { key: "cutlets", label: "Котлеты / штуки" },
              { key: "baking", label: "Выпечка / порции" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setKind(item.key)}
                className={`chip ${kind === item.key ? "chip-active" : ""}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-display text-[18px] text-ink">Параметры и выход</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {kind !== "cutlets" ? (
            <label className="block">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">
                Объём посуды, мл
              </span>
              <input
                value={baseVolume}
                onChange={(event) => setBaseVolume(event.target.value)}
                inputMode="numeric"
                className="field tabular"
              />
            </label>
          ) : null}
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-muted">Порций</span>
            <input
              value={servings}
              onChange={(event) => setServings(event.target.value)}
              inputMode="decimal"
              className="field tabular"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-muted">
              Подготовка, мин
            </span>
            <input
              value={prepMinutes}
              onChange={(event) => setPrepMinutes(event.target.value)}
              inputMode="numeric"
              className="field tabular"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-muted">Готовка, мин</span>
            <input
              value={cookMinutes}
              onChange={(event) => setCookMinutes(event.target.value)}
              inputMode="numeric"
              className="field tabular"
            />
          </label>
          {kind !== "dish" ? (
            <>
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">
                  Штук в партии
                </span>
                <input
                  value={pieces}
                  onChange={(event) => setPieces(event.target.value)}
                  inputMode="numeric"
                  className="field tabular"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">
                  Вес одной, г
                </span>
                <input
                  value={pieceWeight}
                  onChange={(event) => setPieceWeight(event.target.value)}
                  inputMode="numeric"
                  className="field tabular"
                />
              </label>
            </>
          ) : null}
        </div>
        <div className="flex justify-between gap-2.5">
          <div className="shrink-0">
            <span className="mb-1 block text-[11.5px] font-semibold text-muted">Эмодзи</span>
            <div className="flex h-[46px] items-center gap-2 rounded-xl border border-line bg-[#faf8f0] px-3 text-[18px]" aria-label="Эмодзи рецепта">
              <span aria-hidden>{emoji}</span>
              <span className="text-[12px] font-semibold text-muted">
                {CATEGORIES.find((item) => item.key === category)?.label ?? category}
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <span className="mb-1 block text-[11.5px] font-semibold text-muted">Цвет карточки</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(ACCENTS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccent(key)}
                  aria-label={`Цвет ${key}`}
                  className={`h-8 w-8 rounded-xl bg-gradient-to-br ${accentOf(key).tile} ${
                    accent === key ? "ring-2 ring-moss ring-offset-2" : ""
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] text-ink">Состав</h2>
          <span className="text-[11.5px] text-muted">{chosenIngredients.length} ингредиентов</span>
        </div>
        <div className="space-y-2.5">
          {rows.map((row, index) => {
            const selected = ingredientMap.get(Number(row.ingredientId));
            const grams = toNumber(row.amountG);
            const kcal = selected ? (selected.kcal * grams) / 100 : 0;
            return (
              <div key={row.key} className="rounded-2xl border border-line bg-[#fdfbf5] p-2.5">
                <div className="flex items-center gap-1.5">
                  <select
                    value={row.ingredientId}
                    onChange={(event) => updateRow(row.key, { ingredientId: event.target.value })}
                    className="field flex-1 py-2 text-[13px]"
                    aria-label={`Ингредиент ${index + 1}`}
                  >
                    <option value="">Выберите ингредиент…</option>
                    {INGREDIENT_CATEGORIES.map((group) => {
                      const groupItems = available.filter((item) => item.category === group);
                      if (groupItems.length === 0) return null;
                      return (
                        <optgroup key={group} label={group}>
                          {groupItems.map((item) => (
                            <option
                              key={item.id}
                              value={item.id}
                              disabled={item.kosherStatus === "unclean"}
                            >
                              {item.name}
                              {item.kosherStatus === "unclean" ? " — не употребляется" : ""}
                              {item.isCustom ? " (мой)" : ""}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setRows((current) => current.filter((entry) => entry.key !== row.key))
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line text-[15px] text-muted"
                    aria-label="Удалить ингредиент"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={row.amountG}
                    onChange={(event) => updateRow(row.key, { amountG: event.target.value })}
                    inputMode="decimal"
                    placeholder={selected?.unit === "ml" ? "мл" : "граммы"}
                    className="field w-24 shrink-0 py-2 text-[13px] tabular"
                  />
                  <input
                    value={row.note}
                    onChange={(event) => updateRow(row.key, { note: event.target.value })}
                    placeholder="Примечание (по желанию)"
                    className="field min-w-0 flex-1 py-2 text-[13px]"
                  />
                </div>
                {selected ? (
                  <p className="mt-1.5 text-[11px] text-muted">
                    {fmt(kcal)} ккал · Б {fmt((selected.protein * grams) / 100, 1)} · Ж{" "}
                    {fmt((selected.fat * grams) / 100, 1)} · У {fmt((selected.carbs * grams) / 100, 1)}{" "}
                    · Кл {fmt((selected.fiber * grams) / 100, 1)}
                    {selected.kosherStatus === "unclean" ? " · не употребляется" : ""}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={addRow} className="btn-ghost text-[12.5px]">
            + Ингредиент
          </button>
          <button
            type="button"
            onClick={() => setShowCustom((value) => !value)}
            className="btn-ghost text-[12.5px]"
          >
            + Свой ингредиент
          </button>
        </div>

        {showCustom ? (
          <div className="rounded-2xl border border-line bg-[#fbf8f0] p-3">
            <p className="text-[12.5px] font-semibold text-ink">Новый ингредиент (на 100 г)</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              Продукты, которые не употребляются по библейскому принципу питания, добавить нельзя —
              проверка пройдёт автоматически.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                value={custom.name}
                onChange={(event) => setCustom({ ...custom, name: event.target.value })}
                placeholder="Название"
                className="field col-span-2 py-2 text-[13px]"
              />
              <select
                value={custom.category}
                onChange={(event) => setCustom({ ...custom, category: event.target.value })}
                className="field col-span-2 py-2 text-[13px]"
              >
                {INGREDIENT_CATEGORIES.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
              {[
                { key: "kcal", label: "ккал" },
                { key: "protein", label: "белки" },
                { key: "fat", label: "жиры" },
                { key: "carbs", label: "углеводы" },
                { key: "fiber", label: "клетчатка" },
                { key: "pieceWeightG", label: "вес 1 шт, г" },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-0.5 block text-[10.5px] text-muted">{field.label}</span>
                  <input
                    value={custom[field.key as keyof typeof custom]}
                    onChange={(event) => setCustom({ ...custom, [field.key]: event.target.value })}
                    inputMode="decimal"
                    className="field py-2 text-[13px] tabular"
                  />
                </label>
              ))}
            </div>
            {customError ? <p className="mt-2 text-[11.5px] text-[#a03d24]">{customError}</p> : null}
            <button
              type="button"
              onClick={() => void createIngredient()}
              disabled={customBusy}
              className="btn-primary mt-2 w-full py-2.5 text-[12.5px]"
            >
              {customBusy ? "Добавляем…" : "Добавить в справочник"}
            </button>
          </div>
        ) : null}

        <div className="rounded-2xl bg-moss-soft/60 px-3.5 py-3 text-[12px] text-[#3f5a48]">
          <p className="font-semibold text-ink">
            Итого: {fmt(preview.totalGrams)} г · {fmt(preview.total.kcal)} ккал ·{" "}
            {fmt(preview.total.kj)} кДж
          </p>
          <p className="mt-0.5 tabular">
            На 100 г: {fmt(preview.per100.kcal)} ккал · Б {fmt(preview.per100.protein, 1)} · Ж{" "}
            {fmt(preview.per100.fat, 1)} · У {fmt(preview.per100.carbs, 1)} · Кл{" "}
            {fmt(preview.per100.fiber, 1)}
          </p>
          <p className="mt-0.5 tabular">
            На порцию: {fmt(preview.perServing.kcal)} ккал · {fmt(preview.perServing.kj)} кДж
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#3f5a48]">
            <span>
              🌿 По Духу пророчества: {principlesPreview.score}/100
            </span>
            <span className="font-normal">
              растительное {principlesPreview.plantPercent}%
              {principlesPreview.positives[0] ? ` · ${principlesPreview.positives[0]}` : ""}
            </span>
          </p>
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-display text-[18px] text-ink">Шаги приготовления</h2>
        <textarea
          value={steps}
          onChange={(event) => setSteps(event.target.value)}
          rows={6}
          placeholder="Каждый шаг с новой строки"
          className="field resize-none leading-relaxed"
        />
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-semibold text-muted">Совет</span>
          <textarea
            value={tips}
            onChange={(event) => setTips(event.target.value)}
            rows={2}
            className="field resize-none"
            placeholder="Что важно знать при готовке"
          />
        </label>
      </section>

      {!kashrut.ok || kashrut.warnings.length > 0 || violations.length > 0 ? (
        <section className="space-y-2">
          {violations.map((item, index) => (
            <p
              key={`${item.source}-${index}`}
              className="rounded-2xl bg-[#fbe3dd] px-3.5 py-2.5 text-[12px] leading-snug text-[#a03d24]"
            >
              <span className="font-semibold">{item.source}: </span>
              {item.reason}
            </p>
          ))}
          {!kashrut.ok
            ? kashrut.violations.map((item, index) => (
                <p
                  key={`local-${index}`}
                  className="rounded-2xl bg-[#fbe3dd] px-3.5 py-2.5 text-[12px] leading-snug text-[#a03d24]"
                >
                  <span className="font-semibold">{item.source}: </span>
                  {item.reason}
                </p>
              ))
            : null}
          {warnings.map((warning, index) => (
            <p
              key={`warn-${index}`}
              className="rounded-2xl bg-gold-soft px-3.5 py-2.5 text-[12px] leading-snug text-[#6f5a25]"
            >
              {warning}
            </p>
          ))}
          {kashrut.warnings.map((warning, index) => (
            <p
              key={`local-warn-${index}`}
              className="rounded-2xl bg-gold-soft px-3.5 py-2.5 text-[12px] leading-snug text-[#6f5a25]"
            >
              {warning}
            </p>
          ))}
        </section>
      ) : (
        <KosherNote text="Проверка пройдена: в составе нет свинины, кролика, рыбы без чешуи, моллюсков, крови и падали (Лев. 11). Блюдо также оценивается по советам Э. Уайт о простом растительном столе." />
      )}

      {error ? (
        <p className="rounded-2xl bg-[#fbe3dd] px-3.5 py-3 text-[12.5px] font-medium text-[#a03d24]">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <button type="submit" disabled={busy || !kashrut.ok} className="btn-primary flex-1">
          {busy ? "Сохраняем…" : recipe ? "Сохранить изменения" : "Создать рецепт"}
        </button>
        <Link href={recipe ? `/recipes/${recipe.slug}` : "/recipes"} className="btn-ghost">
          Отмена
        </Link>
      </div>
    </form>
  );
}
