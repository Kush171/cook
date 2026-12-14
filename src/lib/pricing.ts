export type ChainKey =
  | "pyaterochka"
  | "magnit"
  | "lenta"
  | "dixy"
  | "perekrestok"
  | "vkusvill";

export type ChainMeta = {
  key: ChainKey;
  label: string;
  short: string;
  color: string;
  url: string;
  city: string;
  note: string;
};

export const CHAINS: ChainMeta[] = [
  {
    key: "pyaterochka",
    label: "Пятёрочка",
    short: "5",
    color: "#d82027",
    url: "https://5ka.ru/catalog",
    city: "федеральная сеть",
    note: "мягкий дискаунтер, магазины у дома",
  },
  {
    key: "magnit",
    label: "Магнит",
    short: "М",
    color: "#b51e2b",
    url: "https://magnit.ru/catalog",
    city: "федеральная сеть",
    note: "магазины у дома и гипермаркеты",
  },
  {
    key: "lenta",
    label: "Лента",
    short: "Л",
    color: "#0a5aa8",
    url: "https://lenta.com/catalog/",
    city: "федеральная сеть",
    note: "гипермаркеты, большой ассортимент круп",
  },
  {
    key: "dixy",
    label: "Дикси",
    short: "Д",
    color: "#e2231a",
    url: "https://dixy.ru/catalog/",
    city: "федеральная сеть",
    note: "магазины у дома",
  },
  {
    key: "perekrestok",
    label: "Перекрёсток",
    short: "П",
    color: "#00843d",
    url: "https://perekrestok.ru/catalog",
    city: "федеральная сеть",
    note: "супермаркеты, широкий выбор овощей",
  },
  {
    key: "vkusvill",
    label: "ВкусВилл",
    short: "В",
    color: "#4b9b45",
    url: "https://vkusvill.ru/goods/",
    city: "федеральная сеть",
    note: "готовая еда и растительные продукты",
  },
];

export const CHAIN_MAP = new Map(CHAINS.map((chain) => [chain.key, chain]));

export const chainLabel = (key: string) => CHAIN_MAP.get(key as ChainKey)?.label ?? key;

export const PACK_SIZES: Record<string, number[]> = {
  "Мясо и рыба": [400, 500, 700, 900],
  Овощи: [500, 700, 1000, 1200],
  "Крупы и бобовые": [400, 800, 900, 1000],
  Молочное: [200, 400, 500, 900],
  Яйца: [550],
  "Фрукты и сухофрукты": [400, 500, 1000],
  Бакалея: [200, 300, 500, 1000],
  "Зелень и специи": [20, 50, 100, 200],
  Прочее: [500, 1000],
};

export type PriceRow = {
  ingredientId: number;
  ingredientName: string;
  category: string;
  unit: string;
  chain: string;
  packGrams: number;
  packPrice: number;
  inStock: boolean;
  source: string;
  updatedAt: string;
};

export type IngredientComparison = {
  ingredientId: number;
  name: string;
  category: string;
  unit: string;
  options: Array<PriceRow & { pricePer100: number; pricePerKg: number }>;
  best: (PriceRow & { pricePer100: number; pricePerKg: number }) | null;
  worstPricePer100: number;
  savingsPer100: number;
  averagePricePer100: number;
};

export const pricePer100 = (row: { packGrams: number; packPrice: number }) =>
  row.packGrams > 0 ? (row.packPrice / row.packGrams) * 100 : 0;

export function compareIngredient(rows: PriceRow[]): IngredientComparison | null {
  if (rows.length === 0) return null;
  const first = rows[0];
  const options = rows
    .map((row) => {
      const per100 = pricePer100(row);
      return {
        ...row,
        pricePer100: Math.round(per100 * 100) / 100,
        pricePerKg: Math.round(per100 * 10 * 100) / 100,
      };
    })
    .sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      return a.pricePer100 - b.pricePer100;
    });
  const available = options.filter((option) => option.inStock);
  const best = available[0] ?? options[0] ?? null;
  const worst = available[available.length - 1] ?? options[options.length - 1];
  const average =
    options.reduce((sum, option) => sum + option.pricePer100, 0) / Math.max(options.length, 1);
  return {
    ingredientId: first.ingredientId,
    name: first.ingredientName,
    category: first.category,
    unit: first.unit,
    options,
    best,
    worstPricePer100: worst?.pricePer100 ?? 0,
    savingsPer100:
      best && worst ? Math.round((worst.pricePer100 - best.pricePer100) * 100) / 100 : 0,
    averagePricePer100: Math.round(average * 100) / 100,
  };
}

export type ChainTotal = {
  chain: string;
  label: string;
  color: string;
  total: number;
  covered: number;
  missing: number;
};

export type BasketEstimate = {
  lines: Array<{
    ingredientId: number;
    name: string;
    amountG: number;
    unit: string;
    packs: number;
    cost: number;
    chain: string;
    chainLabel: string;
    pricePer100: number;
  }>;
  retailTotal: number;
  mixedTotal: number;
  chains: ChainTotal[];
  bestChain: ChainTotal | null;
  uncovered: number;
  covered: number;
  cheapestTotal: number;
  mostExpensiveTotal: number;
  savings: number;
  updatedAt: string | null;
};

/**
 * Стоимость покупки с учётом целых упаковок.
 * retailTotal — всё в одной выбранной сети, mixedTotal — каждый продукт
 * в сети с минимальной ценой (реалистичный «умный» маршрут).
 */
export function estimateBasket(
  items: Array<{ ingredientId: number; name: string; amountG: number; unit: string }>,
  prices: PriceRow[],
  preferredChain?: string | null,
): BasketEstimate {
  const byIngredient = new Map<number, PriceRow[]>();
  for (const row of prices) {
    const list = byIngredient.get(row.ingredientId) ?? [];
    list.push(row);
    byIngredient.set(row.ingredientId, list);
  }

  const usable = items.filter((item) => item.amountG > 0);
  const chainNames = Array.from(new Set(prices.map((row) => row.chain)));
  const chains: ChainTotal[] = chainNames
    .map((chain) => {
      let total = 0;
      let covered = 0;
      let missing = 0;
      for (const item of usable) {
        const options = (byIngredient.get(item.ingredientId) ?? []).filter(
          (row) => row.chain === chain && row.inStock,
        );
        if (options.length === 0) {
          missing += 1;
          continue;
        }
        const cheapest = options.sort((a, b) => pricePer100(a) - pricePer100(b))[0];
        const packs = Math.max(1, Math.ceil(item.amountG / cheapest.packGrams));
        total += packs * cheapest.packPrice;
        covered += 1;
      }
      return {
        chain,
        label: chainLabel(chain),
        color: CHAIN_MAP.get(chain as ChainKey)?.color ?? "#555",
        total: Math.round(total * 100) / 100,
        covered,
        missing,
      };
    })
    .filter((chain) => chain.covered > 0)
    .sort((a, b) => a.missing - b.missing || a.total - b.total);

  const targetChain =
    chains.find((chain) => chain.chain === preferredChain) ??
    chains.find((chain) => chain.chain === "pyaterochka") ??
    chains[0];

  const lines: BasketEstimate["lines"] = [];
  let mixedTotal = 0;
  let uncovered = 0;
  let cheapestTotal = 0;
  let mostExpensiveTotal = 0;

  for (const item of usable) {
    const options = (byIngredient.get(item.ingredientId) ?? []).filter((row) => row.inStock);
    if (options.length === 0) {
      uncovered += 1;
      continue;
    }
    const chosenForChain =
      options.filter((row) => row.chain === targetChain?.chain) ?? [];
    const chosen =
      (chosenForChain.length > 0 ? chosenForChain : options).sort(
        (a, b) => pricePer100(a) - pricePer100(b),
      )[0];
    const packs = Math.max(1, Math.ceil(item.amountG / chosen.packGrams));
    const cost = packs * chosen.packPrice;
    lines.push({
      ingredientId: item.ingredientId,
      name: item.name,
      amountG: Math.round(item.amountG),
      unit: item.unit,
      packs,
      cost: Math.round(cost * 100) / 100,
      chain: chosen.chain,
      chainLabel: chainLabel(chosen.chain),
      pricePer100: Math.round(pricePer100(chosen) * 100) / 100,
    });

    const sortedByPackCost = [...options].sort(
      (a, b) => a.packPrice - b.packPrice || pricePer100(a) - pricePer100(b),
    );
    for (const option of sortedByPackCost) {
      const optionPacks = Math.max(1, Math.ceil(item.amountG / option.packGrams));
      const optionCost = optionPacks * option.packPrice;
      if (cheapestTotal === 0 || optionCost < cheapestTotal) cheapestTotal = optionCost;
    }
    const cheapestOption = sortedByPackCost[0];
    mixedTotal += Math.max(1, Math.ceil(item.amountG / cheapestOption.packGrams)) * cheapestOption.packPrice;
    mostExpensiveTotal += Math.max(
      1,
      Math.ceil(item.amountG / sortedByPackCost[sortedByPackCost.length - 1].packGrams),
    ) * sortedByPackCost[sortedByPackCost.length - 1].packPrice;
  }

  const retailTotal = lines
    .filter((line) => line.chain === targetChain?.chain)
    .reduce((sum, line) => sum + line.cost, 0);

  const updatedAt =
    prices
      .map((row) => row.updatedAt)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

  return {
    lines,
    retailTotal: Math.round((retailTotal > 0 ? retailTotal : mixedTotal) * 100) / 100,
    mixedTotal: Math.round(mixedTotal * 100) / 100,
    chains,
    bestChain: chains[0] ?? null,
    uncovered,
    covered: lines.length,
    cheapestTotal: Math.round(cheapestTotal * 100) / 100,
    mostExpensiveTotal: Math.round(mostExpensiveTotal * 100) / 100,
    savings: Math.max(0, Math.round((mostExpensiveTotal - mixedTotal) * 100) / 100),
    updatedAt,
  };
}

export const formatRub = (value: number) =>
  `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(value))} ₽`;
