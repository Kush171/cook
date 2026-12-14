"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, EmptyState } from "@/components/ui";
import { PLAN_SLOTS, slotLabel } from "@/lib/plan";
import { QUOTES, quoteForDayOffset, quoteForRecipe } from "@/lib/quotes";
import type { Quote } from "@/lib/quotes";
import type { PlanWeek } from "@/lib/plan";
import { accentOf, categoryLabel } from "@/lib/constants";
import { fmt } from "@/lib/nutrition";
import { relativeDayLabel, shiftISODate, todayISO } from "@/lib/date";
import type { WeeklyShopping } from "@/lib/queries";
import { PUBLIC_CATALOGS } from "@/lib/places";

type Option = {
  id: number;
  title: string;
  category: string;
  emoji: string;
  plantBased: boolean;
};

const plural = (count: number, one: string, few: string, many: string) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
};

type Props = {
  week: PlanWeek;
  start: string;
  options: Option[];
  targets: { kcal: number; protein: number };
  shopping: WeeklyShopping | null;
  today: PlanWeek["days"][number] | null;
};

export default function PlanClient({ week, start, options, targets, shopping, today }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openSlot, setOpenSlot] = useState<string | null>(null);
  const [expandedDay, setExpandedDay] = useState<string | null>(today?.date ?? start);

  const go = (nextStart: string) => {
    router.push(`/plan?start=${nextStart}`);
  };

  const generate = async () => {
    setBusy("generate");
    setMessage(null);
    try {
      const response = await fetch("/api/plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start }),
      });
      const data = (await response.json()) as { error?: string; meals?: number };
      if (!response.ok) throw new Error(data.error ?? "Не удалось составить план.");
      setMessage(`План на неделю готов: ${data.meals ?? 0} блюд. Два основных приёма пищи в день.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка генерации.");
    } finally {
      setBusy(null);
    }
  };

  const setCell = async (date: string, slot: string, recipeId: number | null) => {
    setBusy(`${date}:${slot}`);
    setMessage(null);
    try {
      const response = await fetch("/api/plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, slot, recipeId }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить.");
      setOpenSlot(null);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка сохранения.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-[22px] leading-tight text-ink">Неделя по принципам</h1>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => go(shiftISODate(start, -7))}
          className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface text-muted"
          aria-label="Предыдущая неделя"
        >
          ←
        </button>
        <div className="flex-1 text-center">
          <p className="text-[12.5px] font-semibold text-ink">
            {relativeDayLabel(start)} — {relativeDayLabel(shiftISODate(start, 6))}
          </p>
          <p className="text-[10.5px] text-muted">7 дней · план можно менять в любой момент</p>
        </div>
        <button
          type="button"
          onClick={() => go(shiftISODate(start, 7))}
          className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface text-muted"
          aria-label="Следующая неделя"
        >
          →
        </button>
      </div>

      <section className="card p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-moss p-2.5 text-[#f6f2e6]">
            <p className="text-[18px] font-semibold leading-none tabular">{week.plannedMeals}</p>
            <p className="mt-1 text-[10px] leading-tight text-[#cdd7c7]">блюд по плану</p>
          </div>
          <div className="rounded-2xl border border-line bg-[#fbf8f0] p-2.5">
            <p className="text-[18px] font-semibold leading-none text-moss tabular">
              {week.plantBasedMeals}
            </p>
            <p className="mt-1 text-[10px] leading-tight text-muted">растительных</p>
          </div>
          <div className="rounded-2xl border border-line bg-[#fbf8f0] p-2.5">
            <p className="text-[18px] font-semibold leading-none text-ink tabular">{week.avgScore}</p>
            <p className="mt-1 text-[10px] leading-tight text-muted">балл принципов</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void generate()}
          disabled={busy === "generate"}
          className="btn-primary mt-3 w-full"
        >
          {busy === "generate"
            ? "Составляем…"
            : week.plannedMeals > 0
              ? "Пересобрать план на неделю"
              : "Составить план на неделю"}
        </button>
        <p className="mt-2 text-[11px] leading-snug text-muted">
          Учитываем ваши нормы ({fmt(targets.kcal)} ккал, {Math.round(targets.protein)} г белка),
          разнообразие и растительные блюда. Каждый день — полноценный рацион: завтрак, обед
          (первое + гарнир) и, при желании, лёгкий ужин.
        </p>
        {message ? <p className="mt-2 text-[12px] text-moss">{message}</p> : null}
      </section>

      {today ? (
        <section className="rounded-[24px] border border-line bg-[#f2eee0] p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d6a3c]">
              Сегодня
            </p>
            <Badge tone="line">{fmt(today.kcal)} ккал</Badge>
          </div>
          <div className="mt-2 space-y-2">
            {PLAN_SLOTS.filter((slot) => today.cells[slot.key]).map((slot) => {
              const cell = today.cells[slot.key];
              if (!cell) return null;
              return (
                <Link
                  key={slot.key}
                  href={`/recipes/${cell.slug}`}
                  className="flex items-center gap-2.5 rounded-2xl bg-surface px-3 py-2.5"
                >
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${accentOf(cell.accent).tile} text-[17px]`}
                  >
                    {cell.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] uppercase tracking-wide text-muted">
                      {slot.label}
                    </span>
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {cell.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-[10.5px] text-muted tabular">
                    {cell.kcalPerServing} ккал
                    <br />×{cell.servings}
                  </span>
                </Link>
              );
            })}
            {today.meals === 0 ? (
              <p className="text-[12px] text-muted">
                На сегодня блюд нет. Составьте полноценный план или добавьте блюдо вручную ниже.
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="space-y-2.5">
        {week.days.map((day) => {
          const expanded = expandedDay === day.date || week.days.length <= 3;
          const isToday = day.date === todayISO();
          return (
            <div key={day.date} className="card p-3.5">
              <button
                type="button"
                onClick={() => setExpandedDay(expanded ? null : day.date)}
                className="flex w-full items-center justify-between text-left"
              >
                <span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[13.5px] font-semibold text-ink">
                      {relativeDayLabel(day.date)}
                    </span>
                    {isToday ? <Badge tone="moss">сегодня</Badge> : null}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-muted">
                    {day.meals} {plural(day.meals, "блюдо", "блюда", "блюд")} · {fmt(day.kcal)} ккал · принципы {day.avgScore}/100
                    {day.plantBasedMeals > 0 ? ` · растительных ${day.plantBasedMeals}` : ""}
                  </span>
                </span>
                <span aria-hidden className="text-muted">
                  {expanded ? "−" : "+"}
                </span>
              </button>

              {expanded ? (
                <div className="mt-2 space-y-2">
                  {(() => {
                    const dayIndex = week.days.findIndex((item) => item.date === day.date);
                    const quote = QUOTES.find((item) => item.id === day.quoteId) ?? quoteForDayOffset(Math.max(dayIndex, 0));
                    return (
                      <div className="rounded-2xl border border-line bg-[#fffdf6] px-3 py-2">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
                          Тема дня · «{quote.topic}»
                        </p>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-[#3d4a41]">«{quote.text}»</p>
                        <p className="mt-1 text-[9.5px] text-muted">
                          <a
                            href={quote.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline decoration-dotted"
                          >
                            {quote.sourceLabel}
                          </a>
                        </p>
                      </div>
                    );
                  })()}
                  {PLAN_SLOTS.map((slot) => {
                    const cell = day.cells[slot.key];
                    const key = `${day.date}:${slot.key}`;
                    const isOpen = openSlot === key;
                    const isDinnerSlot = slot.key === "dinner" && !cell;
                    const dinnerQuote: Quote | null = isDinnerSlot
                      ? QUOTES.find((item) => item.id === "light-dinner") ?? null
                      : null;
                    return (
                      <div key={slot.key} className="rounded-2xl border border-line bg-[#fdfbf5] p-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-wide text-muted">
                              {slot.emoji} {slot.label}
                            </p>
                            {dinnerQuote ? (
                              <p className="mt-0.5 text-[11px] italic leading-snug text-muted">
                                «{dinnerQuote.text.slice(0, 140).trim()}…»
                                <a
                                  href={dinnerQuote.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ml-1 not-italic text-[9.5px] text-[#8a6d1a] underline decoration-dotted"
                                >
                                  {dinnerQuote.sourceLabel}
                                </a>
                              </p>
                            ) : null}
                            {cell ? (
                              <Link
                                href={`/recipes/${cell.slug}`}
                                className="block truncate text-[13px] font-medium text-ink"
                              >
                                {cell.emoji} {cell.title}
                              </Link>
                            ) : (
                              <p className="text-[12px] text-muted">не выбрано</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {cell ? (
                              <span className="text-[10px] text-muted tabular">
                                {cell.kcalPerServing} ккал ×{cell.servings}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => setOpenSlot(isOpen ? null : key)}
                              className="rounded-lg bg-moss-soft px-2 py-1 text-[11px] font-semibold text-moss"
                            >
                              {cell ? "заменить" : "выбрать"}
                            </button>
                            {cell ? (
                              <button
                                type="button"
                                onClick={() => void setCell(day.date, slot.key, null)}
                                disabled={busy === key}
                                className="grid h-6 w-6 place-items-center rounded-md text-[13px] text-muted"
                                aria-label="Убрать блюдо"
                              >
                                ×
                              </button>
                            ) : null}
                          </div>
                        </div>
                        {cell ? (
                          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted">
                            <span>{categoryLabel(cell.category)}</span>
                            <span>·</span>
                            <span>принципы {cell.principleScore}/100</span>
                            {cell.plantBased ? (
                              <span className="rounded-full bg-moss-soft px-1.5 py-0.5 font-semibold text-moss">
                                растительное
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                        {isOpen ? (
                          <div className="mt-2">
                            <select
                              defaultValue={cell?.recipeId ? String(cell.recipeId) : ""}
                              onChange={(event) => {
                                const value = Number(event.target.value);
                                if (value > 0) void setCell(day.date, slot.key, value);
                              }}
                              className="field py-2 text-[12.5px]"
                              aria-label={`Выбрать блюдо на ${slotLabel(slot.key)}`}
                            >
                              <option value="">Выберите блюдо…</option>
                              {options.map((option) => (
                                <option key={option.id} value={option.id}>
                                  {option.emoji} {option.title}
                                  {option.plantBased ? " · 🌿" : ""}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </section>

      {week.plannedMeals === 0 ? (
        <EmptyState
          title="Неделя ещё не спланирована"
          text="Нажмите «Составить план на неделю» — подберём полноценные дни: завтрак, обед (первое + гарнир) и лёгкий ужин, с учётом растительной основы, разнообразия и ваших норм калорий."
          action={
            <button type="button" onClick={() => void generate()} className="btn-primary">
              Составить план
            </button>
          }
        />
      ) : null}

      {shopping && shopping.lines.length > 0 ? (
        <section className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] text-ink">Список покупок на неделю</h2>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                {shopping.recipes} {plural(shopping.recipes, "блюдо", "блюда", "блюд")} ·{" "}
                {shopping.lines.length} ингредиентов · суммарные граммовки
              </p>
            </div>
            <Badge tone="moss">{Math.round(shopping.servings)} порций</Badge>
          </div>
          <div className="mt-2.5 divide-y divide-line">
            {shopping.lines.slice(0, 18).map((line) => (
              <div key={line.ingredientId} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate text-[12px] text-ink">{line.name}</span>
                <span className="shrink-0 text-[11.5px] font-semibold text-ink tabular">
                  {fmt(line.amountG)} {line.unit === "ml" ? "мл" : "г"}
                </span>
              </div>
            ))}
          </div>
          {shopping.lines.length > 18 ? (
            <p className="mt-1 text-[10.5px] text-muted">и ещё {shopping.lines.length - 18} позиций</p>
          ) : null}
          <p className="mt-2 rounded-xl bg-gold-soft/70 px-3 py-2 text-[10.5px] leading-snug text-[#6f5a25]">
            Цены и наличие не рассчитываются по примерным данным. Откройте каталог сети, выберите свой адрес
            и проверьте актуальный ассортимент.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {PUBLIC_CATALOGS.map((catalog) => (
              <a
                key={catalog.chain}
                href={catalog.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-line px-3 py-2 text-center text-[11px] font-semibold text-moss"
              >
                {catalog.label} · каталог ↗
              </a>
            ))}
          </div>
          <Link href="/shops" className="mt-2 inline-flex text-[11.5px] font-semibold text-moss">
            Найти магазины у выбранного места →
          </Link>
        </section>
      ) : null}
    </div>
  );
}
