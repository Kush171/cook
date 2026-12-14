"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui";
import { CHAINS, chainLabel, formatRub } from "@/lib/pricing";
import type { IngredientComparison } from "@/lib/pricing";
import { fmt } from "@/lib/nutrition";

type Props = {
  comparisons: IngredientComparison[];
  pantryIds: number[];
  initialIngredientId?: number | null;
};


function pluralBasket(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "продукт";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "продукта";
  return "продуктов";
}

const PACKAGES_PER_KG_CATEGORIES = new Set(["Овощи", "Фрукты и сухофрукты"]);

const preferPerKg = (category: string) => PACKAGES_PER_KG_CATEGORIES.has(category);

const unitLabel = (category: string) => (preferPerKg(category) ? "/1 кг" : "/100 г");
const perUnit = (option: { pricePer100: number; pricePerKg: number }, category: string) =>
  preferPerKg(category) ? option.pricePerKg : option.pricePer100;
const avgPerUnit = (averagePricePer100: number, category: string) =>
  preferPerKg(category) ? Math.round(averagePricePer100 * 10 * 100) / 100 : averagePricePer100;
const savingsPerUnit = (savingsPer100: number, category: string) =>
  preferPerKg(category) ? Math.round(savingsPer100 * 10 * 100) / 100 : savingsPer100;

export default function PriceCompare({ comparisons, pantryIds, initialIngredientId }: Props) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(initialIngredientId ?? null);
  const [basket, setBasket] = useState<Record<number, string>>({});
  const [editor, setEditor] = useState<{ chain: string; packGrams: string; packPrice: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return comparisons.filter((item) => item.name.toLowerCase().includes(q)).slice(0, 8);
  }, [comparisons, query]);

  const selected = comparisons.find((item) => item.ingredientId === selectedId) ?? null;

  const basketLines = useMemo(() => {
    return Object.entries(basket)
      .map(([id, grams]) => {
        const comparison = comparisons.find((item) => item.ingredientId === Number(id));
        const amountG = Number(grams.replace(",", "."));
        if (!comparison || !comparison.best || !Number.isFinite(amountG) || amountG <= 0) return null;
        const packs = Math.max(1, Math.ceil(amountG / comparison.best.packGrams));
        return {
          ingredientId: comparison.ingredientId,
          name: comparison.name,
          amountG,
          packs,
          cost: packs * comparison.best.packPrice,
          chain: comparison.best.chain,
          chainLabel: chainLabel(comparison.best.chain),
        };
      })
      .filter((line): line is NonNullable<typeof line> => line !== null);
  }, [basket, comparisons]);

  const basketTotal = basketLines.reduce((sum, line) => sum + line.cost, 0);
  const basketUncovered = Object.entries(basket)
    .filter(([, grams]) => Number(grams.replace(",", ".")) > 0)
    .filter(([id]) => {
      const comparison = comparisons.find((item) => item.ingredientId === Number(id));
      return !comparison?.best;
    });
  const chainTotals = CHAINS.map((chain) => {
    let total = 0;
    let covered = 0;
    for (const line of basketLines) {
      const comparison = comparisons.find((item) => item.ingredientId === line.ingredientId);
      const option = comparison?.options.find((item) => item.chain === chain.key && item.inStock);
      if (!option) continue;
      total += Math.max(1, Math.ceil(line.amountG / option.packGrams)) * option.packPrice;
      covered += 1;
    }
    return { chain, total, covered };
  })
    .filter((entry) => entry.covered > 0)
    .sort((a, b) => a.total - b.total);

  const savePrice = async () => {
    if (!selected || !editor) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredientId: selected.ingredientId,
          chain: editor.chain,
          packGrams: Number(editor.packGrams.replace(",", ".")),
          packPrice: Number(editor.packPrice.replace(",", ".")),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить цену.");
      setMessage(`Цена обновлена: ${chainLabel(editor.chain)} — ${formatRub(Number(editor.packPrice))}.`);
      setEditor(null);
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка сохранения.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-[26px] border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-[20px] leading-tight text-ink">Найти продукт и сравнить</h1>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gold-soft text-[19px]">🛒</span>
        </div>
        <div className="relative mt-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Продукт: морковь, фарш, творог, чечевица…"
            className="field"
            aria-label="Поиск продукта для сравнения цен"
          />
          {matches.length > 0 ? (
            <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-2xl border border-line bg-surface shadow-xl">
              {matches.map((item) => (
                <button
                  key={item.ingredientId}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.ingredientId);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between gap-2 border-b border-line px-3 py-2.5 text-left last:border-0 hover:bg-moss-soft/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] text-ink">{item.name}</span>
                    <span className="text-[10px] text-muted">{item.category}</span>
                  </span>
                  <span className="shrink-0 text-right text-[10.5px] text-moss">
                    от {formatRub(perUnit(item.best ?? { pricePer100: 0, pricePerKg: 0 }, item.category))}{unitLabel(item.category)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {comparisons.slice(0, 12).map((item) => (
            <button
              key={item.ingredientId}
              type="button"
              onClick={() => setSelectedId(item.ingredientId)}
              className={`chip shrink-0 px-2.5 py-1.5 text-[11px] ${selectedId === item.ingredientId ? "chip-active" : ""}`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </section>

      {selected ? (
        <section className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[19px] text-ink">{selected.name}</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                {selected.category} · средняя цена {formatRub(avgPerUnit(selected.averagePricePer100, selected.category))}{unitLabel(selected.category)}
              </p>
            </div>
            {selected.savingsPer100 > 0 ? (
              <span className="rounded-full bg-moss px-2.5 py-1 text-[10.5px] font-semibold text-[#fbfaf2]">выгода до {formatRub(savingsPerUnit(selected.savingsPer100, selected.category))}{unitLabel(selected.category)}</span>
            ) : null}
          </div>

          <div className="mt-2.5 space-y-1.5">
            {selected.options.map((option) => {
              const chain = CHAINS.find((item) => item.key === option.chain);
              const isBest = selected.best?.chain === option.chain;
              return (
                <div
                  key={option.chain}
                  className={`rounded-2xl border p-2.5 ${isBest ? "border-moss bg-moss-soft/50" : "border-line bg-[#fdfcf8]"}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-bold text-white"
                      style={{ backgroundColor: chain?.color ?? "#555" }}
                    >
                      {chain?.short ?? "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                        {option.chain === chain?.key ? chain.label : chainLabel(option.chain)}
                        {isBest ? <span className="rounded-full bg-moss px-1.5 py-0.5 text-[8.5px] font-bold text-[#fbfaf2]">выгодно</span> : null}
                        {!option.inStock ? <span className="text-[9px] text-clay">нет в наличии</span> : null}
                      </p>
                      <p className="text-[10px] text-muted">
                        упаковка {fmt(option.packGrams)} г · {formatRub(perUnit(option, selected.category))}{unitLabel(selected.category)} ·{" "}
                        {option.source === "user" ? "цена уточнена" : "ориентировочно"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[13px] font-semibold text-ink tabular">{formatRub(option.packPrice)}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setEditor({
                            chain: option.chain,
                            packGrams: String(option.packGrams),
                            packPrice: String(option.packPrice),
                          })
                        }
                        className="text-[9.5px] font-semibold text-moss underline"
                      >
                        уточнить
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {editor ? (
            <div className="mt-3 rounded-2xl border border-line bg-[#f7f6ee] p-3">
              <p className="text-[11.5px] font-semibold text-ink">
                Уточнить цену: {chainLabel(editor.chain)}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] text-muted">Вес упаковки, г</span>
                  <input
                    value={editor.packGrams}
                    onChange={(event) => setEditor({ ...editor, packGrams: event.target.value })}
                    inputMode="decimal"
                    className="field py-2 text-[12px] tabular"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] text-muted">Цена, ₽</span>
                  <input
                    value={editor.packPrice}
                    onChange={(event) => setEditor({ ...editor, packPrice: event.target.value })}
                    inputMode="decimal"
                    className="field py-2 text-[12px] tabular"
                  />
                </label>
              </div>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => void savePrice()} disabled={busy} className="btn-primary flex-1 py-2 text-[12px]">
                  {busy ? "Сохраняем…" : "Сохранить цену"}
                </button>
                <button type="button" onClick={() => setEditor(null)} className="btn-ghost py-2 text-[12px]">
                  Отмена
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              value={basket[selected.ingredientId] ?? ""}
              onChange={(event) =>
                setBasket((current) => ({ ...current, [selected.ingredientId]: event.target.value }))
              }
              inputMode="decimal"
              placeholder="Сколько граммов нужно?"
              className="field flex-1 py-2 text-[12px] tabular"
              aria-label="Количество в граммах"
            />
            <span className="text-[11px] text-muted">
              {comparisons.find((item) => item.ingredientId === selected.ingredientId)?.best
                ? `лучшая: ${chainLabel(selected.best?.chain ?? "")}`
                : ""}
            </span>
          </div>
          {pantryIds.includes(selected.ingredientId) ? (
            <p className="mt-2 text-[10.5px] text-moss">Отмечено в «Что есть» — возможно, покупать не нужно.</p>
          ) : null}
          {message ? <p className="mt-2 text-[11.5px] text-moss">{message}</p> : null}
        </section>
      ) : (
        <EmptyState title="Выберите продукт" text="Найдите продукт по названию или выберите из списка, чтобы увидеть цены сетей." />
      )}

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] text-ink">Корзина и выгодный маршрут</h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Укажите граммовки — посчитаем стоимость с целыми упаковками
            </p>
          </div>
          <span className="rounded-full bg-moss px-2.5 py-1 text-[10.5px] font-semibold text-[#fbfaf2]">{basketLines.length} продуктов</span>
        </div>
        {basketUncovered.length > 0 ? (
          <div className="mt-3 rounded-2xl border border-[#e8d8b7] bg-gold-soft/60 px-3 py-2.5">
            <p className="text-[11.5px] font-semibold text-[#6f5a25]">
              Уточнить цену — нет в каталоге: {basketUncovered.length} {pluralBasket(basketUncovered.length)}
            </p>
            <p className="mt-0.5 text-[10.5px] leading-snug text-[#8a7440]">
              {basketUncovered
                .map(([id]) => comparisons.find((item) => item.ingredientId === Number(id))?.name)
                .filter(Boolean)
                .join(", ")}
              . Эти {pluralBasket(basketUncovered.length)} нет цены ни в одном каталоге сетей — указывайте её вручную или уточняйте у продавца.
            </p>
          </div>
        ) : null}
        {basketLines.length === 0 ? (
          <p className="mt-2 text-[11.5px] text-muted">
            Добавьте продукт выше. Подсказка: в разделе рецепта стоимость считается автоматически на выбранный объём.
          </p>
        ) : (
          <>
            <div className="mt-2 divide-y divide-line">
              {basketLines.map((line) => (
                <div key={line.ingredientId} className="flex items-center gap-2 py-1.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] text-ink">{line.name}</p>
                    <p className="text-[10px] text-muted">
                      {line.amountG} г · {line.packs} упак. · {line.chainLabel}
                    </p>
                  </div>
                  <span className="text-[11.5px] font-semibold text-ink tabular">{formatRub(line.cost)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setBasket((current) => {
                        const next = { ...current };
                        delete next[line.ingredientId];
                        return next;
                      })
                    }
                    className="grid h-6 w-6 place-items-center rounded-md text-[13px] text-muted"
                    aria-label="Убрать продукт"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 rounded-2xl bg-moss px-3.5 py-3 text-[#f6f2e6]">
              <div className="flex items-end justify-between">
                <span className="text-[11.5px] text-[#cdd7c7]">Итого по лучшим ценам</span>
                <span className="font-display text-[24px] leading-none tabular">{formatRub(basketTotal)}</span>
              </div>
            </div>
            <div className="mt-2 space-y-1">
              {chainTotals.map((entry) => (
                <div key={entry.chain.key} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.chain.color }} />
                    {entry.chain.label}
                  </span>
                  <span className={`tabular ${entry === chainTotals[0] ? "font-semibold text-moss" : "text-ink"}`}>
                    {formatRub(entry.total)}
                    {entry.covered < basketLines.length ? ` · нет ${basketLines.length - entry.covered}` : ""}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-snug text-muted">
              Цены ориентировочные и обновляются вручную в этом каталоге. Перед покупкой проверьте
              стоимость и наличие на сайте выбранной сети.
            </p>
            <Link href="/pantry" className="mt-2 inline-flex text-[11.5px] font-semibold text-moss">
              Сравнить с тем, что уже есть дома →
            </Link>
          </>
        )}
      </section>
    </div>
  );
}
