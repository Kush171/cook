import type { RecipeFull } from "./nutrition";

export type KitchenTool = {
  key: string;
  label: string;
  group: "Техника" | "Посуда" | "Инструменты";
  emoji: string;
};

export const KITCHEN_TOOLS: KitchenTool[] = [
  { key: "pot", label: "Кастрюля", group: "Посуда", emoji: "🍲" },
  { key: "stock-pot", label: "Большая кастрюля 5 л", group: "Посуда", emoji: "🥘" },
  { key: "frying-pan", label: "Сковорода", group: "Посуда", emoji: "🍳" },
  { key: "grill-pan", label: "Гриль-сковорода", group: "Посуда", emoji: "🍳" },
  { key: "saute-pan", label: "Сотейник", group: "Посуда", emoji: "🥘" },
  { key: "wok", label: "Вок", group: "Посуда", emoji: "🥡" },
  { key: "saucepan", label: "Ковш", group: "Посуда", emoji: "🥣" },
  { key: "steamer", label: "Пароварка", group: "Посуда", emoji: "♨️" },
  { key: "pressure-cooker", label: "Скороварка", group: "Посуда", emoji: "⏱️" },
  { key: "oven", label: "Духовка", group: "Техника", emoji: "🔥" },
  { key: "convection-oven", label: "Духовка с конвекцией", group: "Техника", emoji: "🌡️" },
  { key: "microwave", label: "Микроволновка", group: "Техника", emoji: "📻" },
  { key: "microwave-grill", label: "Микроволновка с грилем", group: "Техника", emoji: "🔆" },
  { key: "multicooker", label: "Мультиварка", group: "Техника", emoji: "🍚" },
  { key: "multicooker-pressure", label: "Мультиварка-скороварка", group: "Техника", emoji: "🧭" },
  { key: "air-fryer", label: "Аэрогриль", group: "Техника", emoji: "🌬️" },
  { key: "slow-cooker", label: "Медленноварка", group: "Техника", emoji: "🐢" },
  { key: "bread-maker", label: "Хлебопечка", group: "Техника", emoji: "🍞" },
  { key: "yogurt-maker", label: "Йогуртница", group: "Техника", emoji: "🥛" },
  { key: "dehydrator", label: "Сушилка для фруктов", group: "Техника", emoji: "🍏" },
  { key: "blender", label: "Блендер", group: "Техника", emoji: "🥤" },
  { key: "immersion-blender", label: "Погружной блендер", group: "Техника", emoji: "🥣" },
  { key: "high-speed-blender", label: "Мощный блендер", group: "Техника", emoji: "⚡" },
  { key: "food-processor", label: "Кухонный комбайн", group: "Техника", emoji: "⚙️" },
  { key: "hand-mixer", label: "Ручной миксер", group: "Техника", emoji: "🌀" },
  { key: "stand-mixer", label: "Планетарный миксер", group: "Техника", emoji: "🧁" },
  { key: "dough-mixer", label: "Тестомес", group: "Техника", emoji: "🥖" },
  { key: "coffee-grinder", label: "Кофемолка", group: "Техника", emoji: "☕" },
  { key: "spice-grinder", label: "Мельница для специй", group: "Техника", emoji: "🧂" },
  { key: "meat-grinder", label: "Мясорубка", group: "Техника", emoji: "🥩" },
  { key: "juicer", label: "Соковыжималка", group: "Техника", emoji: "🍊" },
  { key: "kitchen-scale", label: "Кухонные весы", group: "Техника", emoji: "⚖️" },
  { key: "sous-vide", label: "Су-вид", group: "Техника", emoji: "🛁" },
  { key: "electric-griddle", label: "Электрогриль", group: "Техника", emoji: "🔌" },
  { key: "toaster", label: "Тостер", group: "Техника", emoji: "🥪" },
  { key: "sandwich-maker", label: "Гриль-бутербродница", group: "Техника", emoji: "🧇" },
  { key: "deep-fryer", label: "Фритюрница", group: "Техника", emoji: "🍟" },
  { key: "vacuum-sealer", label: "Вакуумный упаковщик", group: "Техника", emoji: "📦" },
  { key: "whisk", label: "Венчик", group: "Инструменты", emoji: "〰️" },
  { key: "mixing-bowl", label: "Глубокая миска", group: "Посуда", emoji: "🥣" },
  { key: "grater", label: "Тёрка", group: "Инструменты", emoji: "🧀" },
  { key: "fine-grater", label: "Мелкая тёрка", group: "Инструменты", emoji: "🧂" },
  { key: "rolling-pin", label: "Скалка", group: "Инструменты", emoji: "🥖" },
  { key: "baking-tin", label: "Форма для выпечки", group: "Посуда", emoji: "🍰" },
  { key: "springform", label: "Разъёмная форма", group: "Посуда", emoji: "🎂" },
  { key: "loaf-pan", label: "Форма для хлеба", group: "Посуда", emoji: "🍞" },
  { key: "muffin-tin", label: "Форма для маффинов", group: "Посуда", emoji: "🧁" },
  { key: "baking-sheet", label: "Противень", group: "Посуда", emoji: "🟫" },
  { key: "parchment-paper", label: "Пергамент", group: "Инструменты", emoji: "📜" },
  { key: "knife", label: "Хороший нож", group: "Инструменты", emoji: "🔪" },
  { key: "cutting-board", label: "Разделочная доска", group: "Посуда", emoji: "🪵" },
  { key: "strainer", label: "Сито / дуршлаг", group: "Инструменты", emoji: "🫗" },
  { key: "measuring-cup", label: "Мерный стакан", group: "Посуда", emoji: "🥛" },
  { key: "measuring-spoons", label: "Мерные ложки", group: "Инструменты", emoji: "🥄" },
  { key: "thermometer", label: "Кулинарный термометр", group: "Инструменты", emoji: "🌡️" },
  { key: "silicone-mat", label: "Силиконовый коврик", group: "Инструменты", emoji: "🧶" },
  { key: "colander", label: "Дуршлаг", group: "Инструменты", emoji: "🫙" },
  { key: "ladle", label: "Половник", group: "Инструменты", emoji: "🥄" },
  { key: "spatula", label: "Лопатка", group: "Инструменты", emoji: "🧑‍🍳" },
  { key: "tongs", label: "Щипцы", group: "Инструменты", emoji: "🥢" },
  { key: "kitchen-torch", label: "Кулинарная горелка", group: "Инструменты", emoji: "🔥" },
  { key: "mandoline", label: "Овощерезка", group: "Инструменты", emoji: "🥕" },
  { key: "citrus-press", label: "Соковыжималка для цитрусов", group: "Инструменты", emoji: "🍋" },
  { key: "garlic-press", label: "Чеснокодавилка", group: "Инструменты", emoji: "🧄" },
  { key: "potato-masher", label: "Толкушка", group: "Инструменты", emoji: "🥔" },
  { key: "kitchen-twine", label: "Кулинарная нить", group: "Инструменты", emoji: "🧵" },
  { key: "cake-mold", label: "Форма для торта", group: "Посуда", emoji: "🎂" },
  { key: "cooling-rack", label: "Решётка для остывания", group: "Инструменты", emoji: "🧺" },
  { key: "pastry-brush", label: "Кондитерская кисть", group: "Инструменты", emoji: "🖌️" },
  { key: "piping-bag", label: "Кондитерский мешок", group: "Инструменты", emoji: "🎨" },
  { key: "kitchen-scissors", label: "Кухонные ножницы", group: "Инструменты", emoji: "✂️" },
  { key: "salad-spinner", label: "Салатница-центрифуга", group: "Инструменты", emoji: "🥗" },
  { key: "mason-jars", label: "Банки для заготовок", group: "Посуда", emoji: "🫙" },
  { key: "fermentation-crock", label: "Посуда для ферментации", group: "Посуда", emoji: "🏺" },
];

export const DEFAULT_KITCHEN_TOOLS = [
  "pot",
  "frying-pan",
  "oven",
  "multicooker",
  "whisk",
  "mixing-bowl",
  "grater",
  "knife",
  "cutting-board",
];

export type CustomKitchenTool = { key: string; label: string };

export const toolByKey = (key: string, custom: CustomKitchenTool[] = []) =>
  KITCHEN_TOOLS.find((tool) => tool.key === key) ??
  (custom.find((tool) => tool.key === key)
    ? {
        key,
        label: custom.find((tool) => tool.key === key)?.label ?? key,
        group: "Инструменты" as const,
        emoji: "🧰",
      }
    : { key, label: key, group: "Инструменты" as const, emoji: "🧰" });

export type EquipmentStep = {
  required: string;
  label: string;
  available: boolean;
  method: string;
  extraMinutes: number;
  upgraded: boolean;
};

export type EquipmentAssessment = {
  steps: EquipmentStep[];
  ownedCount: number;
  requiredCount: number;
  extraMinutes: number;
  adapted: boolean;
  preferredTools: string[];
  cooker: { available: boolean; label: string; alternatives: string[] } | null;
};

const titleOrSteps = (recipe: RecipeFull) => `${recipe.title} ${recipe.steps.join(" ")}`.toLowerCase();

export function inferredTools(recipe: RecipeFull): string[] {
  if (recipe.equipment?.length) return recipe.equipment;
  const text = titleOrSteps(recipe);
  const tools: string[] = [];
  if (recipe.kind === "smoothie" || /блендер|пробейте|взбейте.*однород|смузи/.test(text)) {
    tools.push("blender");
  }
  if (/взбейте яйца|взбить яйца|взбейте.*пены|бисквит|шарлотк|булочк|кекс|торт/.test(text)) {
    tools.push("mixer");
  }
  if (/натрите|натереть|крупной тёрке|крупной терке/.test(text)) {
    tools.push("grater");
  }
  if (/раскатайте|раскатать|тесто прямоугольник/.test(text)) {
    tools.push("rolling-pin");
  }
  if (recipe.kind === "baking" && recipe.devices.includes("oven")) {
    tools.push("baking-tin");
  }
  return Array.from(new Set(tools));
}

export function assessEquipment(
  recipe: RecipeFull,
  owned: string[],
  custom: CustomKitchenTool[] = [],
): EquipmentAssessment {
  const ownedSet = new Set(owned);
  const tools = inferredTools(recipe);
  const steps: EquipmentStep[] = tools.map((required) => {
    if (required === "mixer") {
      if (ownedSet.has("stand-mixer")) {
        return {
          required,
          label: "Планетарный миксер",
          available: true,
          method: "Планетарный миксер: взбивайте на средней скорости 2–3 минуты.",
          extraMinutes: -4,
          upgraded: true,
        };
      }
      if (ownedSet.has("hand-mixer")) {
        return {
          required,
          label: "Ручной миксер",
          available: true,
          method: "Ручной миксер: взбивайте на средней скорости 4–5 минут.",
          extraMinutes: 0,
          upgraded: false,
        };
      }
      if (ownedSet.has("food-processor") || ownedSet.has("dough-mixer")) {
        return {
          required,
          label: "Миксер / комбайн",
          available: true,
          method: "Взбейте массу в кухонном комбайне или тестомесе на средней скорости 3–4 минуты.",
          extraMinutes: -1,
          upgraded: true,
        };
      }
      if (ownedSet.has("whisk")) {
        return {
          required,
          label: "Миксер или венчик",
          available: true,
          method: "Миксера нет — взбейте венчиком вручную 6–8 минут до светлой пышной массы.",
          extraMinutes: 6,
          upgraded: false,
        };
      }
      return {
        required,
        label: "Миксер или венчик",
        available: true,
        method: "Без миксера: энергично взбейте венчиком, а если его нет — вилкой, 8–10 минут.",
        extraMinutes: 9,
        upgraded: false,
      };
    }
    if (required === "blender") {
      if (ownedSet.has("blender")) {
        return {
          required,
          label: "Блендер",
          available: true,
          method: "Взбейте в блендере до желаемой текстуры.",
          extraMinutes: 0,
          upgraded: false,
        };
      }
      if (ownedSet.has("immersion-blender")) {
        return {
          required,
          label: "Погружной блендер",
          available: true,
          method: "Погружной блендер подходит: измельчайте порциями в высокой ёмкости.",
          extraMinutes: 1,
          upgraded: false,
        };
      }
      if (ownedSet.has("food-processor") || ownedSet.has("juicer") || ownedSet.has("meat-grinder")) {
        return {
          required,
          label: "Кухонный комбайн",
          available: true,
          method: "Измельчите в кухонном комбайне (или соковыжималке/мясорубке с насадкой); возможны небольшие кусочки.",
          extraMinutes: 2,
          upgraded: false,
        };
      }
      if (ownedSet.has("mason-jars") || ownedSet.has("colander")) {
        return {
          required,
          label: "Блендер или ручная замена",
          available: true,
          method:
            "Блендера нет: протрите ягоды через дуршлаг / сито, разомните фрукты вилкой и взбейте венчиком в высокой банке. Текстура будет гуще; добавьте 6 минут.",
          extraMinutes: 6,
          upgraded: false,
        };
      }
      return {
        required,
        label: "Блендер или ручная замена",
        available: true,
        method:
          "Блендера нет: мягкие фрукты разомните вилкой, ягоды протрите через сито и тщательно размешайте венчиком. Текстура будет гуще, на 1 порцию уйдёт примерно на 7 минут больше.",
        extraMinutes: 7,
        upgraded: false,
      };
    }
    const tool = toolByKey(required, custom);
    const available = ownedSet.has(required);
    const alternative =
      required === "grater"
        ? "Тёрки нет: нарежьте овощи тонкой соломкой ножом; добавьте 3 минуты."
        : required === "rolling-pin"
          ? "Скалки нет: раскатайте тесто чистой бутылкой или прижмите ладонями."
          : required === "baking-tin"
            ? "Формы нет: используйте любую жаропрочную форму подходящего объёма или противень с пергаментом."
            : `Подготовьте ${tool.label.toLowerCase()} или укажите его в профиле.`;
    return {
      required,
      label: tool.label,
      available: available || ["grater", "rolling-pin", "baking-tin"].includes(required),
      method: available ? `${tool.emoji} ${tool.label} есть на кухне.` : alternative,
      extraMinutes: available ? 0 : required === "grater" ? 3 : 0,
      upgraded: false,
    };
  });

  const deviceMap: Record<string, string> = {
    pot: "pot",
    pan: "frying-pan",
    oven: "oven",
    multicooker: "multicooker",
  };
  const possibleCookers = recipe.devices.filter((device) => device !== "none");
  const presentCooker = possibleCookers.find((device) => ownedSet.has(deviceMap[device] ?? device));
  const cooker =
    possibleCookers.length > 0
      ? {
          available: Boolean(presentCooker),
          label: presentCooker
            ? toolByKey(deviceMap[presentCooker] ?? presentCooker, custom).label
            : toolByKey(deviceMap[possibleCookers[0]] ?? possibleCookers[0], custom).label,
          alternatives: possibleCookers.map((device) => toolByKey(deviceMap[device] ?? device, custom).label),
        }
      : null;

  return {
    steps,
    ownedCount: steps.filter((step) => step.available).length,
    requiredCount: steps.length,
    extraMinutes: steps.reduce((sum, step) => sum + step.extraMinutes, 0),
    adapted: steps.some((step) => step.extraMinutes !== 0 || step.upgraded),
    preferredTools: Array.from(ownedSet),
    cooker,
  };
}

export function toolFitScore(recipe: RecipeFull, owned: string[], custom: CustomKitchenTool[] = []) {
  const assessment = assessEquipment(recipe, owned, custom);
  const cookerBonus = assessment.cooker?.available ? 12 : 0;
  const missingCost = assessment.steps.filter((step) => !step.available).length * 10;
  return Math.max(0, Math.min(100, 70 + cookerBonus + assessment.ownedCount * 8 - missingCost));
}

export const equipmentImageNote = "На странице рецепта показана замена отсутствующей техники и добавочное время.";
