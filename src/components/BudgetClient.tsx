"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, Card, SectionTitle } from "@/components/ui";
import {
  buildBudgetPlan,
  DIET_LABELS,
  formatBudgetRub,
  SCOPE_LABELS,
  SCOPE_SUB,
  type BudgetScope,
  type DietPreference,
  type RecipeCost,
} from "@/lib/budget";
import { formatRub } from "@/lib/pricing";

type Props = {
  summaries: RecipeCost[];
  defaultMealsPerDay: number;
  startISO: string;
};

const SCOPE_ORDER: BudgetScope[] = ["meal", "day", "week"];
const DIET_ORDER: DietPreference[] = ["any", "poultry", "plant"];
const MEAL_CHOICES = [2, 3, 4];

export default function BudgetClient({ summaries, defaultMealsPerDay, startISO }: Props) {
  const [budget, setBudget] = useState("2500");
  const [scope, setScope] = useState<BudgetScope>("week");
  const [mealsPerDay, setMealsPerDay] = useState(Math.min(Math.max(defaultMealsPerDay, 2), 4));
  const [diet, setDiet] = useState<DietPreference>("any");

  const budgetValue = Math.max(0, Math.round(Number(budget.replace(/\s/g, "").replace(",", ".")) || 0));

  const plan = useMemo(
    () =>
      buildBudgetPlan(summaries, {
        budget: budgetValue,
        scope,
        mealsPerDay,
        diet,
        startISO,
      }),
    [summaries, budgetValue, scope, mealsPerDay, diet, startISO],
  );

  const percent = plan.budget > 0 ? Math.min(100, Math.round((plan.totalCost / plan.budget) * 100)) : 0;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[22px] leading-tight text-ink">Сколько готовить на вашу сумму</h1>

      <Card className="p-4">
        <div className="grid gap-3">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Бюджет на выбранный горизонт</span>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                inputMode="numeric"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="2500"
                aria-label="Сумма бюджета"
                className="field flex-1 py-3 text-[22px] font-bold tabular"
              />
              <span className="text-[15px] font-semibold text-muted">₽</span>
            </div>
          </label>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Горизонт</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {SCOPE_ORDER.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setScope(item)}
                  className={`rounded-xl border px-2 py-2.5 text-center ${
                    scope === item ? "border-moss bg-moss text-[#fbfaf2]" : "border-line bg-surface text-[#536056]"
                  }`}
                >
                  <span className="block text-[12px] font-semibold">{SCOPE_LABELS[item]}</span>
                  <span className={`mt-0.5 block text-[9.5px] leading-tight ${scope === item ? "text-[#d6e2d3]" : "text-muted"}`}>
                    {SCOPE_SUB[item]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {scope !== "meal" ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Приёмов в день</p>
                <div className="mt-1.5 flex gap-1.5">
                  {MEAL_CHOICES.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setMealsPerDay(count)}
                      className={`flex-1 rounded-xl border px-2 py-2 text-[13px] font-semibold ${
                        mealsPerDay === count ? "border-moss bg-moss-soft text-moss" : "border-line bg-surface text-[#536056]"
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div />
            )}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Стиль питания</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {DIET_ORDER.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDiet(item)}
                    className={`rounded-xl border px-1.5 py-2 text-[10.5px] font-semibold leading-tight ${
                      diet === item ? "border-moss bg-moss text-[#fbfaf2]" : "border-line bg-surface text-[#536056]"
                    }`}
                  >
                    {DIET_LABELS[item]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {budgetValue > 0 ? (
        <>
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {SCOPE_LABELS[scope]} · всего
                </p>
                <p className="mt-1 font-display text-[30px] leading-none text-ink tabular">
                  {formatBudgetRub(plan.totalCost)}
                </p>
                <p className="mt-1.5 text-[11.5px] text-muted">
                  из бюджета {formatBudgetRub(plan.budget)} ·{" "}
                  {plan.remaining >= 0 ? (
                    <span className="font-semibold text-emerald-700">сэкономлено {formatRub(plan.remaining)}</span>
                  ) : (
                    <span className="font-semibold text-clay">превышение {formatRub(-plan.remaining)}</span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Калории</p>
                <p className="mt-1 font-display text-[22px] leading-none text-ink tabular">{plan.totalKcal.toLocaleString("ru-RU")}</p>
                <p className="mt-1 text-[10.5px] text-muted">{plan.mealCount} приёмов</p>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#efece0]">
              <div
                className={`h-full rounded-full transition-all ${plan.overspent ? "bg-clay" : "bg-moss"}`}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-muted">
              <span>{plan.overspent ? "Превысили" : "Заполнено бюджета"}</span>
              <span className="tabular">{percent}%</span>
            </div>
            {plan.warnings.map((warning) => (
              <p key={warning} className="mt-2 rounded-xl border border-[#f3d9a8] bg-[#fdf6e3] px-3 py-2 text-[11.5px] font-medium text-[#8a6820]">
                ⚠️ {warning}
              </p>
            ))}
          </Card>

          <div className="space-y-3">
            {plan.days.map((day) => (
              <Card key={day.label + String(day.date)} className="overflow-hidden p-0">
                <div className="flex items-center justify-between gap-2 border-b border-line bg-[#faf7ee] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[15px] font-semibold text-ink">{day.label}</span>
                    {day.date ? <span className="text-[11px] text-muted tabular">{day.date.slice(5).replace("-", ".")}</span> : null}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-muted tabular">
                    <span>{day.meals.length} приёма</span>
                    <span className="rounded-full bg-moss-soft px-2 py-0.5 text-moss">{formatRub(day.cost)}</span>
                    <span className="hidden sm:inline">{day.kcal.toLocaleString("ru-RU")} ккал</span>
                  </div>
                </div>
                <div className="divide-y divide-line">
                  {day.meals.map((meal) => (
                    <Link
                      key={meal.slotKey + meal.title}
                      href={`/recipes/${meal.slug}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#faf7ee]"
                    >
                      <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {meal.slotLabel}
                      </span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-soft text-[16px]" aria-hidden>
                        {meal.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-ink">{meal.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted">
                          {meal.plantBased ? (
                            <span className="rounded-full bg-[#e9f0e0] px-1.5 py-0.5 font-semibold text-[#3f5e2c]">растительно</span>
                          ) : null}
                          {meal.note ? <span className="text-clay">{meal.note}</span> : <span>{meal.kcal.toLocaleString("ru-RU")} ккал</span>}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[13px] font-bold text-ink tabular">{formatRub(meal.cost)}</span>
                        <span className="block text-[10px] text-muted">
                          {meal.servings === 1 ? "1 порция" : `${meal.servings} порции`}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-[11.5px] leading-relaxed text-muted">
            Подбор — по стоимости порции, калоражной плотности на 1 ₽ и принципам Духа пророчества. В плане недели блюда не повторяются. В меню 1 порция = 1 основное блюдо.
          </p>
        </>
      ) : (
        <Card className="p-5 text-center">
          <p className="font-display text-[17px] text-ink">Введите сумму, чтобы увидеть план</p>
          <p className="mt-1 text-[12.5px] text-muted">Можно ввести любой горизонталь — приём пищи, день или неделю.</p>
        </Card>
      )}
    </div>
  );
}
