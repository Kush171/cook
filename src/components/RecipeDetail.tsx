"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, KosherNote, MacroRow } from "@/components/ui";
import { MEALS, accentOf, categoryLabel, deviceLabel, volumePresets } from "@/lib/constants";
import { computeRecipe, fmt, nutrientsForGrams } from "@/lib/nutrition";
import type { RecipeFull, Targets } from "@/lib/nutrition";
import { todayISO } from "@/lib/date";
import { evaluateRecipePrinciples } from "@/lib/white";
import { quoteForRecipe } from "@/lib/quotes";
import { assessEquipment, toolByKey } from "@/lib/equipment";
import type { CustomKitchenTool } from "@/lib/equipment";
import { PUBLIC_CATALOGS } from "@/lib/places";
import { estimateBasket, formatRub } from "@/lib/pricing";
import type { PriceRow } from "@/lib/pricing";
import RecipeImage from "@/components/RecipeImage";

type CookingMode = {
  where: string;
  power: string;
  amount: string;
  water: string;
  time: string;
  temp: number | null;
  cookMinutes: number;
};

/**
 * Извлекает фазу духовки из текста шагов: температура и время.
 * Шаги — единственный источник истины о градусах и времени запекания.
 */
function ovenPhase(steps: string[] | undefined): { temp: number; minutes: number | null } | null {
  for (const step of steps ?? []) {
    const tempMatch = /(\d{2,3})\s*°/.exec(step);
    if (!tempMatch) continue;
    const temp = Number(tempMatch[1]);
    // Время из фазы запекания: кусок шага от слова-инструкции до градусов.
    const ovenMatch = /(?:запек|пеките|пек|печ|запеките|запеките)/i.exec(step);
    const segment = ovenMatch ? step.slice(ovenMatch.index, tempMatch.index) : step.slice(0, tempMatch.index);
    const minutesMatch = /(\d{1,3})\s*(?:мин|минут(?:ы)?|минуты)/i.exec(segment);
    return { temp, minutes: minutesMatch ? Number(minutesMatch[1]) : null };
  }
  return null;
}

/** Температура и «Как готовить»: время и градусы берутся из шагов, что и в «Приготовлении». */
function heatSetting(
  recipe: RecipeFull,
  device: string,
): { temp: number | null; label: string; minutes: number } {
  const phase = ovenPhase(recipe.steps);
  if (/air-fryer/.test(device)) {
    if (phase) {
      return { temp: phase.temp, minutes: phase.minutes ?? recipe.cookMinutes, label: `аэрогриль, ${phase.temp} °C, ${phase.minutes ?? recipe.cookMinutes} мин` };
    }
    return { temp: null, minutes: recipe.cookMinutes, label: `аэрогриль, ~180 °C, ${recipe.cookMinutes} мин` };
  }
  if (/oven/.test(device)) {
    if (phase) {
      return { temp: phase.temp, minutes: phase.minutes ?? recipe.cookMinutes, label: `духовка, ${phase.temp} °C, ${phase.minutes ?? recipe.cookMinutes} мин` };
    }
    return { temp: null, minutes: recipe.cookMinutes, label: `духовка, ~190 °C, ${recipe.cookMinutes} мин` };
  }
  return { temp: null, minutes: recipe.cookMinutes, label: "" };
}

function cookingMode(
  recipe: RecipeFull,
  waterMl: number | null,
  volumeLabel: string,
): CookingMode {
  const devs = recipe.devices;
  const phase = ovenPhase(recipe.steps);
  const real = devs.filter((device) => !/^none$/i.test(device));
  const whereDisplay =
    real.length > 0 ? real.map(deviceLabel).join(" / ") : phase ? "Духовка" : "Без нагрева";
  const where = whereDisplay;
  const primary = real[0] ?? devs[0] ?? "";
  let power: string;
  let temp: number | null = null;
  let minutes = recipe.cookMinutes;
  if (/oven|air-fryer/.test(primary)) {
    const heat = heatSetting(recipe, primary);
    temp = heat.temp;
    minutes = heat.minutes;
    power = heat.label;
  } else if (recipe.kind === "baking" && phase) {
    temp = phase.temp;
    minutes = phase.minutes ?? recipe.cookMinutes;
    power = `духовка, ${phase.temp} °C, ${minutes} мин`;
  } else if (phase && (!primary || /none/i.test(primary))) {
    // Нет основной техники, но шаг описывает фазу духовки — честно показываем её.
    temp = phase.temp;
    minutes = phase.minutes ?? recipe.cookMinutes;
    power = `духовка, ${phase.temp} °C, ${minutes} мин`;
  } else if (/multicooker/.test(primary)) {
    power = `мультиварка, режим «Тушение»/«Каша», ${recipe.cookMinutes} мин`;
  } else if (/pan/.test(primary)) {
    power = `сковорода, средний огонь, ${recipe.cookMinutes} мин`;
  } else if (/pot/.test(primary)) {
    power = `кастрюля, средний огонь, ${recipe.cookMinutes} мин`;
  } else if (!primary || /none/.test(primary)) {
    power = "без нагрева — готовится в тарелке";
  } else {
    power = `${recipe.cookMinutes} мин`;
  }
  // Если шаги описывают фазу духовки, а первичное устройство — другая техника,
  // добавляем честно: это режим из рецепта, а не вымышляемое угадывание.
  if (
    phase &&
    !/oven|air-fryer/.test(primary) &&
    !(!primary || /none/i.test(primary)) &&
    recipe.kind !== "baking"
  ) {
    power = `${power} · духовка ${phase.minutes ?? recipe.cookMinutes} мин при ${phase.temp} °C`;
  }
  const amount = `на ${recipe.baseServings} порц. · ${volumeLabel}`;
  const water = waterMl !== null ? `≈ ${fmt(waterMl)} мл` : "не требуется (без жидкости)";
  const time = `${recipe.prepMinutes} мин подготовки · ${minutes} мин готовки`;
  return { where, power, amount, water, time, temp, cookMinutes: minutes };
}

type Props = {
  recipe: RecipeFull;
  targets: Targets;
  defaultVolume: number;
  kitchenTools: string[];
  customKitchenTools: CustomKitchenTool[];
  prices: PriceRow[];
};

type NutritionTab = "serving" | "hundred" | "total";

const chainColor: Record<string, string> = { pyaterochka: "#e11b22", magnit: "#b01c26" };

export default function RecipeDetail({
  recipe,
  targets,
  defaultVolume,
  kitchenTools,
  customKitchenTools,
  prices,
}: Props) {
  const router = useRouter();
  const showVolume = Boolean(recipe.baseVolumeMl);
  const baseVolume = recipe.baseVolumeMl ?? 0;
  const initialVolume = showVolume
    ? recipe.kind === "baking"
      ? baseVolume
      : defaultVolume
    : 0;
  const [volume, setVolume] = useState(initialVolume);
  const [tab, setTab] = useState<NutritionTab>("serving");
  const [pieceGrams, setPieceGrams] = useState(recipe.pieceWeightG ?? 65);
  const [pieceCount, setPieceCount] = useState(1);
  const [diaryGrams, setDiaryGrams] = useState("");
  const [meal, setMeal] = useState("lunch");
  const [date, setDate] = useState(todayISO());
  const [showDiary, setShowDiary] = useState(false);
  const [showPrinciples, setShowPrinciples] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const scaled = useMemo(() => computeRecipe(recipe, volume || null), [recipe, volume]);
  const accent = accentOf(recipe.accent);
  const principles = useMemo(() => evaluateRecipePrinciples(recipe), [recipe]);
  const equipment = useMemo(
    () => assessEquipment(recipe, kitchenTools, customKitchenTools),
    [recipe, kitchenTools, customKitchenTools],
  );
  const adaptedPrepMinutes = Math.max(1, recipe.prepMinutes + equipment.extraMinutes);
  const waterItem = scaled.items.find((item) => /^вод/i.test(item.name.trim()));
  const waterMl = waterItem ? Math.round(waterItem.amountG) : null;
  const volumeLabel = recipe.baseVolumeMl
    ? `${(recipe.baseVolumeMl / 1000).toFixed(1).replace(".", ",")} л`
    : `${recipe.baseServings} порций`;
  const cooking = cookingMode(recipe, waterMl, volumeLabel);
  const hasPieces = Boolean(recipe.piecesPerBatch && recipe.pieceWeightG);
  const cost = useMemo(
    () =>
      estimateBasket(
        scaled.items.map((item) => ({
          ingredientId: item.ingredientId,
          name: item.name,
          amountG: item.amountG,
          unit: item.unit,
        })),
        prices,
        "pyaterochka",
      ),
    [scaled.items, prices],
  );
  const costPerServing = cost.lines.length > 0 ? cost.mixedTotal / Math.max(scaled.servings, 0.5) : 0;
  const coveredIds = new Set(cost.lines.map((line) => line.ingredientId));
  const uncoveredItems = scaled.items.filter((item) => !coveredIds.has(item.ingredientId));

  const presets = useMemo(() => {
    const base = volumePresets(recipe.baseVolumeMl, recipe.kind);
    const withDefault = Array.from(new Set([...base, volume].filter((value) => value > 0)));
    return withDefault.sort((a, b) => a - b);
  }, [recipe.baseVolumeMl, recipe.kind, volume]);

  const activeNutrition =
    tab === "serving" ? scaled.perServing : tab === "hundred" ? scaled.per100 : scaled.total;
  const portionGrams = Math.round(scaled.totalGrams / scaled.servings);
  const pieceNutrition = nutrientsForGrams(scaled.per100, pieceGrams);
  const batchPieces = recipe.piecesPerBatch ?? 0;
  const requiredMinced = Math.round(pieceGrams * pieceCount);
  const macros = [
    { label: "Белки", grams: activeNutrition.protein, kcal: activeNutrition.protein * 4, color: "#2f4a3a" },
    { label: "Жиры", grams: activeNutrition.fat, kcal: activeNutrition.fat * 9, color: "#c29a3f" },
    { label: "Углеводы", grams: activeNutrition.carbs, kcal: activeNutrition.carbs * 4, color: "#bb5f39" },
  ];
  const macroKcal = macros.reduce((acc, macro) => acc + macro.kcal, 0) || 1;

  const submitDiary = async (gramsOverride?: number) => {
    const grams = gramsOverride ?? Number(diaryGrams);
    if (!grams || grams <= 0) {
      setMessage("Укажите вес порции в граммах.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const nutrients = nutrientsForGrams(scaled.per100, grams);
    try {
      const response = await fetch("/api/diary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryDate: date,
          meal,
          title: recipe.title,
          recipeId: recipe.id,
          grams,
          kcal: nutrients.kcal,
          protein: nutrients.protein,
          fat: nutrients.fat,
          carbs: nutrients.carbs,
          fiber: nutrients.fiber,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось добавить запись.");
      setMessage(`Добавлено: ${recipe.title}, ${Math.round(grams)} г (${Math.round(nutrients.kcal)} ккал).`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка добавления.");
    } finally {
      setBusy(false);
    }
  };

  const removeRecipe = async () => {
    if (!window.confirm("Удалить этот рецепт? Действие необратимо.")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/recipes/${recipe.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось удалить.");
      router.push("/recipes");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка удаления.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/recipes" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted">
        <span aria-hidden>←</span> Все рецепты
      </Link>

      <section className="overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_22px_42px_-32px_rgba(29,42,34,0.6)]">
        <div className="group relative h-[230px] sm:h-[290px]">
          <RecipeImage
            recipe={recipe}
            className="absolute inset-0"
            sizes="(max-width: 768px) 100vw, 720px"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18251f]/90 via-[#18251f]/20 to-black/5" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <span className="rounded-full border border-white/30 bg-black/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
              {recipe.emoji} {categoryLabel(recipe.category)}
            </span>
            {recipe.isCustom ? (
              <span className="rounded-full bg-gold-soft px-3 py-1.5 text-[10.5px] font-semibold text-[#6f5a25]">
                мой рецепт
              </span>
            ) : null}
          </div>
          <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/75">
              Библейский принцип питания · Дух пророчества
            </p>
            <h1 className="mt-1 font-display text-[27px] leading-tight sm:text-[32px]">{recipe.title}</h1>
            <p className="mt-1 max-w-xl text-[12px] leading-snug text-white/85">{recipe.subtitle}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-line bg-surface py-3 text-center">
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">Подготовка</p>
            <p className="mt-0.5 text-[13px] font-semibold text-ink">{adaptedPrepMinutes} мин</p>
            {equipment.extraMinutes !== 0 ? (
              <p className="text-[9px] text-muted">под вашу кухню</p>
            ) : null}
          </div>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">Готовка</p>
            <p className="mt-0.5 text-[13px] font-semibold text-ink">{cooking.cookMinutes} мин</p>
          </div>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">Порции</p>
            <p className="mt-0.5 text-[13px] font-semibold text-ink">{fmt(scaled.servings, 1)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-3.5 py-2.5">
          {recipe.devices.map((device) => (
            <Badge key={device} tone="line">{deviceLabel(device)}</Badge>
          ))}
          <Link
            href={`/recipes/${recipe.slug}/edit`}
            className="ml-auto rounded-full bg-moss-soft px-3 py-1.5 text-[11px] font-semibold text-moss"
          >
            ✎ Под себя
          </Link>
        </div>
      </section>
      <section className="card p-4">
        <h2 className="font-display text-[19px] text-ink">Подробно</h2>
        <p className="mt-1 text-[11.5px] leading-snug text-muted">
          Ключевая информация обо всём блюде — техника, режим, температура, вода и время.
        </p>
        <div className="mt-2.5 space-y-2">
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Что</span>
            <span className="text-right text-[12px] font-medium text-ink">{recipe.title}</span>
          </div>
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Где</span>
            <span className="text-right text-[12px] font-medium text-ink">{cooking.where}</span>
          </div>
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Сколько</span>
            <span className="text-right text-[12px] font-medium text-ink">{cooking.amount}</span>
          </div>
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Как готовить</span>
            <span className="text-right text-[12px] font-medium text-ink">{cooking.power}</span>
          </div>
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Вода</span>
            <span className="text-right text-[12px] font-medium text-ink">{cooking.water}</span>
          </div>
          <div className="flex justify-between gap-3 rounded-xl bg-[#fbf8f0] px-3 py-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wide text-muted">Время</span>
            <span className="text-right text-[12px] font-medium text-ink">{cooking.time}</span>
          </div>
        </div>
      </section>


      <section className="card p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[15px] text-ink">Под вашу кухню</h2>
            <Badge tone={equipment.cooker?.available ? "moss" : "gold"}>
              {equipment.cooker?.available ? "техника есть" : "проверьте технику"}
            </Badge>
          </div>
          <Link href="/profile#equipment" className="text-[10.5px] font-semibold text-moss">
            Настроить →
          </Link>
        </div>
        {equipment.cooker ? (
          <p className={`mt-1.5 rounded-xl px-2.5 py-1.5 text-[10.5px] leading-snug ${
            equipment.cooker.available ? "bg-moss-soft/60 text-[#3f5a48]" : "bg-gold-soft/70 text-[#6f5a25]"
          }`}>
            {equipment.cooker.available
              ? `Отмечено: ${equipment.cooker.label}. Также подойдут: ${equipment.cooker.alternatives.join(", ")}.`
              : `Не отмечено в профиле. Подойдут: ${equipment.cooker.alternatives.join(", ")}.`}
          </p>
        ) : null}
        {equipment.steps.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {equipment.steps.map((item) => (
              <span
                key={item.required}
                title={item.method}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-[#fdfbf5] px-2 py-1 text-[10.5px] leading-tight text-ink"
              >
                <span aria-hidden>{item.upgraded ? "⚡" : item.available ? "✓" : "↗"}</span>
                {item.label}
                {item.extraMinutes !== 0 ? (
                  <span className="font-semibold text-muted">{item.extraMinutes > 0 ? `+${item.extraMinutes}` : item.extraMinutes} мин</span>
                ) : null}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1.5 text-[10.5px] text-muted">Дополнительная техника не требуется.</p>
        )}
      </section>

      {showVolume ? (
        <section className="card p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {recipe.kind === "baking" ? "Объём формы" : "Объём посуды"}
              </p>
              <p className="mt-1 font-display text-[26px] leading-none text-ink tabular">
                {(volume / 1000).toFixed(1).replace(".", ",")}
                <span className="ml-1 font-sans text-[13px] font-medium text-muted">л</span>
              </p>
            </div>
            <div className="text-right text-[12px] text-muted">
              <p>
                Выход: <span className="font-semibold text-ink">{fmt(scaled.totalGrams)} г</span>
              </p>
              <p>
                Порций: <span className="font-semibold text-ink">{fmt(scaled.servings, 1)}</span>
              </p>
              <p>
                Коэффициент:{" "}
                <span className="font-semibold text-ink">×{fmt(scaled.factor, 2)}</span>
              </p>
            </div>
          </div>
          <input
            type="range"
            min={Math.max(500, Math.round((baseVolume * 0.4) / 100) * 100)}
            max={Math.round((baseVolume * 2) / 100) * 100}
            step={100}
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            className="mt-3 w-full"
            aria-label="Объём посуды"
          />
          <div className="no-scrollbar -mx-1 mt-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setVolume(preset)}
                className={`chip shrink-0 px-3 py-1.5 text-[12px] ${
                  Math.abs(volume - preset) < 1 ? "chip-active" : ""
                }`}
              >
                {(preset / 1000).toFixed(1).replace(".", ",")} л
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-muted">
            Ингредиенты пересчитаны на выбранный объём. Одинаковая плотность блюда сохранена, поэтому
            БЖУ на 100 г не меняется.
          </p>
        </section>
      ) : null}

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[19px] text-ink">Ингредиенты</h2>
          <span className="text-[11.5px] text-muted">на {fmt(scaled.servings, 1)} порц.</span>
        </div>
        <div className="mt-2 divide-y divide-line">
          {scaled.items.map((item) => (
            <div key={item.ingredientId} className="flex items-start gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] leading-snug text-ink">{item.name}</p>
                {item.note ? <p className="text-[11px] text-muted">{item.note}</p> : null}
              </div>
              <span className="shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-ink tabular">
                {item.displayAmount}
              </span>
              <span className="w-14 shrink-0 text-right text-[11.5px] text-muted tabular">
                {fmt(item.kcal)} ккал
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between rounded-2xl bg-[#fbf8f0] px-3 py-2.5">
          <span className="text-[12.5px] font-semibold text-ink">Итого на всё блюдо</span>
          <span className="text-[12.5px] text-ink tabular">
            {fmt(scaled.totalGrams)} г · {fmt(scaled.total.kcal)} ккал · {fmt(scaled.total.kj)} кДж
          </span>
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[19px] text-ink">Состав блюда</h2>
          <div className="flex rounded-xl bg-[#f1ede2] p-0.5 text-[11px] font-semibold">
            {[
              { key: "serving", label: "порция" },
              { key: "hundred", label: "100 г" },
              { key: "total", label: "всё" },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setTab(option.key as NutritionTab)}
                className={`rounded-[10px] px-2.5 py-1.5 transition-colors ${
                  tab === option.key ? "bg-surface text-ink shadow-sm" : "text-muted"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between rounded-2xl bg-moss p-3.5 text-[#f6f2e6]">
          <div>
            <p className="font-display text-[30px] leading-none tabular">
              {fmt(activeNutrition.kcal)}
              <span className="ml-1 font-sans text-[12px] font-medium text-[#cdd7c7]">ккал</span>
            </p>
            <p className="mt-1 text-[11.5px] text-[#cdd7c7]">
              {fmt(activeNutrition.kj)} кДж ·{" "}
              {tab === "serving" ? `${portionGrams} г порция` : tab === "hundred" ? "на 100 г" : "всё блюдо"}
            </p>
          </div>
          <div className="text-right text-[10.5px] leading-relaxed text-[#cdd7c7]">
            <p>на порцию {fmt(scaled.perServing.kcal, 0)} ккал</p>
            <p>на 100 г {fmt(scaled.per100.kcal, 0)} ккал</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
          <MacroRow label="Белки" value={activeNutrition.protein} target={targets.protein} />
          <MacroRow label="Жиры" value={activeNutrition.fat} target={targets.fat} tone="gold" />
          <MacroRow label="Углеводы" value={activeNutrition.carbs} target={targets.carbs} tone="clay" />
          <MacroRow label="Клетчатка" value={activeNutrition.fiber} target={targets.fiber} tone="ocean" />
        </div>

        <div className="mt-3">
          <div className="flex h-2.5 overflow-hidden rounded-full">
            {macros.map((macro) => (
              <span
                key={macro.label}
                style={{
                  width: `${Math.round((macro.kcal / macroKcal) * 100)}%`,
                  backgroundColor: macro.color,
                }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
            {macros.map((macro) => (
              <span key={macro.label} className="tabular">
                <span
                  className="mr-1 inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: macro.color }}
                />
                {macro.label} {fmt(macro.grams, 1)} г · {Math.round((macro.kcal / macroKcal) * 100)}%
              </span>
            ))}
            <span className="tabular text-[#4d6a54]">Клетчатка {fmt(activeNutrition.fiber, 1)} г</span>
          </div>
        </div>
      </section>

      {hasPieces ? (
        <section className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[19px] text-ink">
                {recipe.kind === "cutlets" ? "Калькулятор котлет" : "Калькулятор порций"}
              </h2>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                Из закладки выходит {batchPieces} шт по {fmt(recipe.pieceWeightG ?? 0)} г
              </p>
            </div>
            <Badge tone="gold">{fmt(scaled.per100.kcal)} ккал/100 г</Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Вес 1 шт, г</span>
              <input
                type="number"
                min={10}
                max={600}
                value={pieceGrams}
                onChange={(event) => setPieceGrams(Math.max(1, Number(event.target.value) || 0))}
                className="field tabular"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Количество, шт</span>
              <input
                type="number"
                min={1}
                max={100}
                value={pieceCount}
                onChange={(event) => setPieceCount(Math.max(1, Number(event.target.value) || 1))}
                className="field tabular"
              />
            </label>
          </div>
          <div className="mt-3 rounded-2xl bg-gold-soft/70 px-3.5 py-3">
            <p className="text-[12.5px] text-[#6f5a25]">
              {recipe.kind === "cutlets" ? "Нужно готового фарша" : "Нужно теста / массы"}:{" "}
              <span className="font-semibold text-ink tabular">{requiredMinced} г</span> на{" "}
              {pieceCount} шт. {batchPieces > 0 ? `(это ${fmt(requiredMinced / batchPieces, 2)} от закладки)` : ""}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">Одна штука</p>
              <p className="mt-0.5 font-semibold text-ink tabular">
                {fmt(pieceNutrition.kcal)} ккал · {fmt(pieceNutrition.kj)} кДж
              </p>
              <p className="text-[11px] text-muted tabular">
                Б {fmt(pieceNutrition.protein, 1)} · Ж {fmt(pieceNutrition.fat, 1)} · У{" "}
                {fmt(pieceNutrition.carbs, 1)} · Кл {fmt(pieceNutrition.fiber, 1)}
              </p>
            </div>
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">
                Все {pieceCount} шт
              </p>
              <p className="mt-0.5 font-semibold text-ink tabular">
                {fmt(pieceNutrition.kcal * pieceCount)} ккал · {fmt(pieceNutrition.kj * pieceCount)} кДж
              </p>
              <p className="text-[11px] text-muted tabular">
                Б {fmt(pieceNutrition.protein * pieceCount, 1)} · Ж{" "}
                {fmt(pieceNutrition.fat * pieceCount, 1)} · У{" "}
                {fmt(pieceNutrition.carbs * pieceCount, 1)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-snug text-muted">
            Формы нет? Ориентируйтесь на вес: {fmt(recipe.pieceWeightG ?? pieceGrams)} г — это
            {recipe.kind === "cutlets" ? " котлета размером с ладонь без пальцев" : " один кусок порции"}.
            {requiredMinced > scaled.totalGrams
              ? " Внимание: указанное количество больше закладки — увеличьте объём или уменьшите число штук."
              : ` Из закладки ${fmt(scaled.totalGrams)} г выйдет примерно ${Math.floor(
                  scaled.totalGrams / Math.max(pieceGrams, 1),
                )} шт.`}
          </p>
          <button
            type="button"
            onClick={() => {
              setDiaryGrams(String(requiredMinced));
              setShowDiary(true);
            }}
            className="btn-ghost mt-3 w-full text-[13px]"
          >
            Внести {pieceCount} шт ({requiredMinced} г) в дневник
          </button>
        </section>
      ) : null}


      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[19px] text-ink">Дневник питания</h2>
          <button
            type="button"
            onClick={() => {
              if (!diaryGrams) setDiaryGrams(String(hasPieces ? pieceGrams * pieceCount : portionGrams));
              setShowDiary((value) => !value);
            }}
            className="text-[12.5px] font-semibold text-moss"
          >
            {showDiary ? "Скрыть" : "+ Добавить"}
          </button>
        </div>
        <p className="mt-1 text-[12px] leading-snug text-muted">
          Укажите фактический вес готового блюда — БЖУ, клетчатка, калории и килоджоули посчитаются по
          составу на 100 г.
        </p>
        {showDiary ? (
          <div className="mt-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">Дата</span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="field"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">Приём</span>
                <select value={meal} onChange={(event) => setMeal(event.target.value)} className="field">
                  {MEALS.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Вес порции, г</span>
              <input
                type="number"
                min={1}
                value={diaryGrams}
                onChange={(event) => setDiaryGrams(event.target.value)}
                className="field tabular"
              />
            </label>
            <button
              type="button"
              onClick={() => void submitDiary()}
              disabled={busy}
              className="btn-primary w-full"
            >
              {busy ? "Сохраняем…" : "Добавить в дневник"}
            </button>
            {message ? <p className="text-[12px] text-moss">{message}</p> : null}
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-muted">
          <Badge tone="line">порция ≈ {portionGrams} г</Badge>
          <Badge tone="line">100 г = {fmt(scaled.per100.kcal)} ккал</Badge>
          <Badge tone="line">{fmt(scaled.per100.protein, 1)} г белка / 100 г</Badge>
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[19px] text-ink">Примерная стоимость</h2>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              Если купить все продукты на {(scaled.totalGrams / 1000).toFixed(1).replace(".", ",")} кг блюда
            </p>
          </div>
          <Badge tone="line">{cost.updatedAt ? "цены ориентировочные · уточняйте в магазине" : "нет цен"}</Badge>
        </div>
        <div className="mt-2 rounded-2xl bg-moss px-3.5 py-3 text-[#f6f2e6]">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10.5px] uppercase tracking-wide text-[#cdd7c7]">Выгодный маршрут</p>
              <p className="mt-0.5 font-display text-[27px] leading-none tabular">{formatRub(cost.mixedTotal)}</p>
            </div>
            <div className="text-right text-[10.5px] leading-relaxed text-[#cdd7c7]">
              <p>{formatRub(costPerServing)} / порция</p>
              <p>{cost.covered} из {cost.lines.length + cost.uncovered} продуктов</p>
            </div>
          </div>
        </div>
        {cost.chains.length > 0 ? (
          <div className="mt-2 space-y-1">
            {cost.chains.slice(0, 4).map((chain, index) => (
              <div key={chain.chain} className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chain.color }} />
                  {chain.label}
                  {chain.missing > 0 ? ` · нет ${chain.missing}` : ""}
                </span>
                <span className={`tabular ${index === 0 ? "font-semibold text-moss" : "text-ink"}`}>
                  {formatRub(chain.total)}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {uncoveredItems.length > 0 ? (
          <div className="mt-2.5 rounded-2xl border border-[#e8d8b7] bg-gold-soft/60 px-3 py-2.5">
            <p className="text-[11.5px] font-semibold text-[#6f5a25]">Уточнить цену — нет в каталоге:</p>
            <ul className="mt-1 space-y-0.5">
              {uncoveredItems.map((item) => (
                <li key={item.ingredientId} className="flex items-center justify-between gap-2 text-[11.5px] text-[#6f5a25]">
                  <span className="truncate">{item.name}</span>
                  <span className="shrink-0 text-[10.5px] font-semibold">уточнить цену</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[10px] leading-snug text-[#8a7440]">
              Открытая справка о доступных сетях и ценах — во вкладке «Магазины». Если продукт нет
              в каталоге магазина, цена не должна быть подставлена: уточняйте её у продавца или на
              сайте выбранной сети.
            </p>
          </div>
        ) : null}
        <Link href="/shops" className="mt-2 inline-flex text-[11.5px] font-semibold text-moss">
          Сравнить цены по продуктам →
        </Link>
        <p className="mt-1.5 text-[10px] leading-snug text-muted">
          Считаем целыми упаковками; часть продуктов останется. Цены можно уточнить во вкладке
          «Магазины» — расчёт сразу обновится.
        </p>
      </section>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[19px] text-ink">Список покупок</h2>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
              Количества уже пересчитаны на выбранный объём посуды
            </p>
          </div>
          <Badge tone="line">{scaled.items.length} позиций</Badge>
        </div>
        <div className="mt-2 divide-y divide-line">
          {scaled.items.map((item) => {
            const line = cost.lines.find((l) => l.ingredientId === item.ingredientId);
            return (
              <div key={item.ingredientId} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate text-[12px] text-ink">{item.name}</span>
                <span className="shrink-0 text-right text-[11.5px] font-semibold text-ink tabular">
                  {fmt(item.amountG)} {item.unit === "ml" ? "мл" : "г"}
                  <span className="ml-1.5 text-[10px] font-medium text-muted">
                    {line ? `${formatRub(line.cost)}` : "уточнить цену"}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 rounded-xl bg-gold-soft/70 px-3 py-2 text-[10.5px] leading-snug text-[#6f5a25]">
          Каталог открыт в интернете, но фактические цены, товары и доставка зависят от адреса и
          проверяются на официальном сайте магазина. Мы не подставляем вымышленные цены и остатки.
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {PUBLIC_CATALOGS.map((catalog) => (
            <a
              key={catalog.chain}
              href={catalog.url}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center rounded-2xl border border-line bg-[#fdfbf5] px-3 py-3 text-center transition-colors hover:border-moss"
            >
              <span className="text-[13px] font-semibold text-ink">{catalog.label}</span>
              <span className="mt-0.5 text-[10px] text-moss">Открыть каталог ↗</span>
            </a>
          ))}
        </div>
        <Link href="/shops" className="mt-2.5 inline-flex text-[11.5px] font-semibold text-moss">
          Найти ближайшие магазины и каталог →
        </Link>
      </section>

      <KosherNote
        text={`Библейский принцип питания соблюдён: свинина, кролик, рыба без чешуи, моллюски, кровь и падаль не используются. Соблюдайте умеренность в сахаре, соли и специях и оставляйте 5–6 часов между приёмами пищи (Законы здоровья; Основы здорового питания).`}
      />

      <section className="card p-4">
        <h2 className="font-display text-[19px] text-ink">Приготовление</h2>
        <ol className="mt-3 space-y-3">
          {recipe.steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-moss-soft text-[11.5px] font-semibold text-moss">
                {index + 1}
              </span>
              <p className="text-[13px] leading-relaxed text-[#3d4a41]">{step}</p>
            </li>
          ))}
        </ol>
        {recipe.tips ? (
          <p className="mt-3 rounded-2xl bg-clay-soft/70 px-3.5 py-2.5 text-[12px] leading-snug text-[#7c3f26]">
            <span className="font-semibold">Совет: </span>
            {recipe.tips}
          </p>
        ) : null}
      </section>


      <section className="overflow-hidden rounded-[28px] border border-line bg-[#1d3529] p-4 text-[#f6f2e6] shadow-[0_22px_42px_-32px_rgba(20,35,26,0.9)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#b9c4ae]">
              По Духу пророчества
            </p>
            <h2 className="mt-1.5 font-display text-[19px] leading-tight">{principles.summary}</h2>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-[30px] leading-none text-gold tabular">
              {principles.score}
              <span className="font-sans text-[11px] font-medium text-[#cdd7c7]">/100</span>
            </p>
            <p className="mt-1 text-[10px] text-[#cdd7c7]">растительное {principles.plantPercent}%</p>
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gold transition-all"
            style={{ width: `${principles.score}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/10 px-2.5 py-2">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#cdd7c7]">Растительность</p>
            <p className="mt-0.5 text-[13px] font-semibold tabular">{principles.plantPercent}%</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-2.5 py-2">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#cdd7c7]">Принципов</p>
            <p className="mt-0.5 text-[13px] font-semibold tabular">{principles.positives.length + principles.cautions.length}</p>
          </div>
        </div>

        {principles.positives.length > 0 ? (
          <ul className="mt-3 space-y-1 text-[12px] leading-snug text-[#d8e4cd]">
            {principles.positives.slice(0, 3).map((item) => (
              <li key={item} className="flex gap-1.5">
                <span aria-hidden className="text-gold">✓</span>
                {item}
              </li>
            ))}
          </ul>
        ) : null}

        {(() => {
          const quote = quoteForRecipe(recipe);
          return (
            <blockquote className="mt-3 rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5">
              <p className="font-display text-[13.5px] leading-snug text-[#f6f2e6]">«{quote.text}»</p>
              <a
                href={quote.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-block text-[10.5px] underline decoration-dotted text-[#cdd7c7]"
              >
                {quote.sourceLabel}
              </a>
            </blockquote>
          );
        })()}

        <button
          type="button"
          onClick={() => setShowPrinciples((value) => !value)}
          aria-expanded={showPrinciples}
          className="mt-3 inline-flex w-full items-center justify-center rounded-2xl border border-white/20 bg-white/5 px-3 py-2.5 text-[12.5px] font-semibold text-[#f6f2e6] transition-colors hover:bg-white/10"
        >
          {showPrinciples ? "Скрыть подробности" : "Подробнее о принципах →"}
        </button>
        {showPrinciples ? (
          <div className="mt-3 space-y-3 border-t border-white/15 pt-3">
            {principles.positives.length > 0 ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b9c4ae]">Подходит</p>
                <ul className="mt-1 space-y-1 text-[12px] leading-snug text-[#d8e4cd]">
                  {principles.positives.map((item) => (
                    <li key={item} className="flex gap-1.5">
                      <span aria-hidden className="text-gold">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {principles.cautions.length > 0 ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b9c4ae]">С осторожностью</p>
                <div className="mt-1.5 space-y-1.5">
                  {principles.cautions.map((caution) => (
                    <div key={caution.title} className="rounded-2xl bg-[#f4e3b8]/15 px-3 py-2">
                      <p className="text-[12px] font-semibold text-[#f4e3b8]">
                        {caution.title}
                        <span className="ml-1.5 text-[9.5px] font-medium text-[#d9c88f]">{caution.ref}</span>
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#e9dbb2]">{caution.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            <Link href="/principles" className="inline-block text-[12px] font-semibold text-[#f4e3b8]">
              Как мы оцениваем блюда →
            </Link>
          </div>
        ) : null}
      </section>

      {message && !showDiary ? <p className="text-[12px] text-moss">{message}</p> : null}

      {recipe.isCustom ? (
        <button
          type="button"
          onClick={() => void removeRecipe()}
          disabled={busy}
          className="w-full rounded-2xl border border-[#e8c9bf] px-4 py-3 text-[12.5px] font-semibold text-[#a03d24]"
        >
          Удалить рецепт
        </button>
      ) : null}

    </div>
  );
}
