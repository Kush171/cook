/**
 * Дословные цитаты Э. Уайт, найденные и проверенные по открытым источникам.
 * Каждая цитата указывает на свой ПЕРВОИСТОЧНИК — книгу, письмо или рукопись самой
 * Елены Уайт — а не на компиляцию, где она перепечатана. Компиляции
 * («Основы здорового питания», «Воздержание», «Советы по здоровому образу жизни»)
 * служат лишь справочным источником, откуда тексты извлечены и лишь помечены.
 * В связанном Google Drive нет оригинальных изданий — все ссылки ведут на веб-источники.
 */
export type Quote = {
  id: string;
  topic: string;
  text: string;
  book: string;
  ref: string;
  sourceUrl: string;
  sourceLabel: string;
};

export const QUOTES: Quote[] = [
  {
    id: "plant-base",
    topic: "Основа стола",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Хлебные злаки, фрукты, орехи и овощи составляют питание, избранное для нас нашим Творцом. Эти продукты, приготовленные, насколько возможно просто и естественно, являются наиболее здоровой и питательной пищей.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "variety-of-day",
    topic: "Разнообразие в день",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Еда в течение дня должна быть разнообразной. Одни и те же блюда, приготовленные одним и тем же образом, не должны появляться на столе раз за разом и день за днем.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "no-big-variety-at-once",
    topic: "Не перегружать за один приём",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Не следует подавать на стол большое разнообразие блюд в один прием пищи, ибо это провоцирует переедание и вызывает несварение пищи в желудке.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "fruit-veg-separate",
    topic: "Фрукты и овощи — разные приёмы",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Неполезно есть фрукты и овощи за один прием пищи. Лучше употреблять фрукты во время одного приема пищи, а овощи — во время другого.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "meal-gap-5-6",
    topic: "Интервал 5–6 часов",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "По крайней мере пять или шесть часов должно отделять один прием пищи от другого, и те, кто захочет испытать это, обнаружат, что есть два раза в день лучше, чем три.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "two-meals-better",
    topic: "Два приёма лучше трёх",
    book: "Письма Е. Уайт",
    ref: "Письмо 73а, 1896",
    text: "Желудок нуждается в заботе. Нельзя беспрерывно нагружать его работой. … Между приемами пищи должно пройти не менее пяти часов. Всегда помните о том, что двухразовое питание гораздо лучше трехразового.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0010.html",
    sourceLabel: "Первоисточник: Письмо Е. Уайт 73а, 1896 · цит. в «Основах здорового питания», гл. 9, § 267",
  },
  {
    id: "breakfast-bigger",
    topic: "Завтрак обильнее",
    book: "Письма Е. Уайт",
    ref: "Письмо 3, 1884",
    text: "По заведенному в обществе обычаю по утрам принят легкий завтрак. Но такой обычай не является наилучшим для желудка. Во время завтрака желудок более расположен к приему большего количества пищи, нежели в течение дня. Сделайте так, чтобы во время завтрака съедать немного больше по сравнению с другими приемами пищи.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0010.html",
    sourceLabel: "Первоисточник: Письмо Е. Уайт 3, 1884 · цит. в «Основах здорового питания», гл. 9, § 268",
  },
  {
    id: "no-late-dinner",
    topic: "Нет позднего ужина",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье», стр. 304",
    text: "Поздний ужин особенно вреден для людей, ведущих сидячий образ жизни. Недомогания, вызванные этой привычкой, часто являются началом болезни, оканчивающейся смертью.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0010.html",
    sourceLabel: "Первоисточник: «Служение исцеления», стр. 304 · цит. в ОЗП, гл. 9, § 269",
  },
  {
    id: "whole-grains-plain",
    topic: "Цельные злаки — просто",
    book: "Христианское воздержание и библейская гигиена",
    ref: "ч. I «Христианское воздержание», стр. 47",
    text: "Фрукты, крупы и овощи, приготовленные просто, без жиров и специй, но с добавлением сливок или молока, — это самая здоровая пища.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0019.html",
    sourceLabel: "Первоисточник: «Христианское воздержание и библейская гигиена», ч. I (1890), стр. 47 · цит. в ОЗП, гл. 19, § 487",
  },
  {
    id: "legume-replace",
    topic: "Бобовые вместо мяса",
    book: "Служение исцеления",
    ref: "«Мясная пища», стр. 316–317",
    text: "Когда мясо исключается из рациона, оно должно быть заменено разнообразными крупами, орехами, овощами, фруктами, что будет и питательно, и вкусно... Мясо должно быть заменено здоровой и недорогой пищей.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0019.html",
    sourceLabel: "Первоисточник: «Служение исцеления», стр. 316–317 · цит. в ОЗП, гл. 19, § 492",
  },
  {
    id: "not-soupy-soup",
    topic: "Не жидкая каша",
    book: "Рукопись",
    ref: "Рукопись 3, 1897",
    text: "Оставляя употребление мяса и переходя на вегетарианское питание, нужно проявить много заботы о том, чтобы на вашем столе всегда была вкусная и со знанием дела приготовленная пища. Часто готовить жидкую кашу — ошибка. Нужно отдавать предпочтение твердой и сухой пище, которая требует тщательного пережевывания.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0019.html",
    sourceLabel: "Первоисточник: рукопись Е. Уайт 3, 1897 · цит. в ОЗП, гл. 19, § 499",
  },
  {
    id: "light-dinner",
    topic: "Легкий ужин",
    book: "Служение исцеления",
    ref: "гл. 25 «Крайности в питании»",
    text: "Обыкновение есть только два раза в день, как правило, приносит пользу здоровью, однако при определенных обстоятельствах людям может потребоваться поесть и третий раз. Но при этом третья трапеза должна состоять из пищи, наиболее легко перевариваемой. Крекеры — английское печенье, или сухари, фрукты или ячменный кофе — вот продукты, наилучшим образом подходящие для вечернего приема пищи.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0025.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 25",
  },
  {
    id: "slow-chew",
    topic: "Тщательно пережевывать",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Есть следует медленно, тщательно пережевывая пищу. Необходимо, чтобы слюна как следует смешивалась с пищей, чтобы желудочный сок вступил в действие.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "water",
    topic: "Вода вместо напитков",
    book: "Статья «Правильное и неправильное употребление воды»",
    ref: "Ревью энд Геральд, 29 июля 1884",
    text: "Пищу не следует запивать водой, во время еды излишним является любое питье. … Но если необходимо утолить жажду, то все, в чем нуждается организм, — это чистая вода, выпитая незадолго до еды или некоторое время спустя. Никогда не пейте чая, кофе, пива, вина или других алкогольных напитков. Вода — это самый лучший напиток, способный очистить ткани организма.",
    sourceUrl: "https://www.otkrovenie.de/book/counsels-on-diet-and-foods/chapter-0025.html",
    sourceLabel: "Первоисточник: ст. Е. Уайт в «Ревью энд Геральд», 29.07.1884 · цит. в ОЗП, гл. 24, § 731",
  },
  {
    id: "low-sugar",
    topic: "Меньше сахара",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Обычно в пищу используют слишком много сахара. Пирожные, сладкие пудинги, кондитерские изделия, желе, джемы являются серьезной причиной несварения пищи в желудке.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
  {
    id: "low-salt",
    topic: "Меньше соли",
    book: "Служение исцеления",
    ref: "гл. 23 «Питание и здоровье»",
    text: "Не употребляйте много соли, избегайте употреблять в пищу соленья и пряности, в изобилии ешьте фрукты, и тогда раздражение пищеварительной системы, вызывающее такое большое желание пить за едой, заметно убавится.",
    sourceUrl: "https://www.otkrovenie.de/book/the-ministry-of-healing/chapter-0023.html",
    sourceLabel: "otkrovenie.de · «Служение исцеления», гл. 23",
  },
];

export const quoteOfTheme = (theme: string): Quote =>
  QUOTES.find((q) => q.topic === theme) ?? QUOTES[0]!;

/** Цитата дня — ротация по дням года. */
export function quoteOfTheDay(dateISO: string): Quote {
  const seed = dateISO.split("-").reduce((acc, part) => acc + Number(part), 0);
  return QUOTES[seed % QUOTES.length]!;
}

/** Название главы книги, откуда взята цитата. */
export function quoteSourceLabel(quote: Quote): string {
  return `${quote.book}, ${quote.ref}`;
}

/** Цитата, наиболее уместная для данного блюда. */
export function quoteForRecipe(recipe: import("./nutrition").RecipeFull): Quote {
  const joined = recipe.items.map((item) => item.ingredient.name.toLowerCase()).join(" ");
  const byId = (id: string) => QUOTES.find((q) => q.id === id) ?? QUOTES[0]!;
  if (/чечевиц|нут|фасол|горох/i.test(joined)) return byId("legume-replace");
  if (/сахар|мед|изюм|курага|чернослив|джем/i.test(joined)) return byId("low-sugar");
  if (/соль/i.test(joined)) return byId("low-salt");
  if (recipe.category === "bakery") return byId("whole-grains-plain");
  if (/греч|овсян|цельнозернов|рис|булгур|киноа|перлов/i.test(joined)) return byId("whole-grains-plain");
  return byId("plant-base");
}

/** Цитатная тема дня недели — циклически. */
const DAY_THEMES = [
  "variety-of-day",
  "plant-base",
  "breakfast-bigger",
  "meal-gap-5-6",
  "fruit-veg-separate",
  "slow-chew",
  "no-late-dinner",
];

export function quoteThemeForDay(offset: number): string {
  return DAY_THEMES[offset % DAY_THEMES.length]!;
}

/** Цитата, которая задаёт тему дня недели. */
export function quoteForDayOffset(offset: number): Quote {
  const theme = quoteThemeForDay(offset);
  return QUOTES.find((q) => q.id === theme) ?? QUOTES[0]!;
}

export function quoteIdByTheme(id: string): string {
  return id;
}
