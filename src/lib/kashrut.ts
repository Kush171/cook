export type UncleanRule = {
  pattern: RegExp;
  reason: string;
};

/**
 * Библейский принцип питания (Лев. 11; Втор. 14), которого придерживаются
 * адвентисты седьмого дня: не употребляются животные без раздвоенных копыт и
 * жвачки, морские обитатели без плавников и чешуи, хищные птицы, насекомые,
 * кровь и падаль. Это принцип здоровья, а не обрядовая традиция.
 */
export const UNCLEAN_RULES: UncleanRule[] = [
  {
    pattern: /свин|бекон|сало\b|ветчин|карбонад|корейк|окорок|грудинк|шпик|порк|pork|bacon|lard|ham\b/i,
    reason: "Свинина не входит в библейский список чистых животных (Лев. 11:7).",
  },
  {
    pattern: /кролик|зайч|rabbit|hare/i,
    reason: "Кролик и заяц не имеют раздвоенных копыт (Лев. 11:6).",
  },
  {
    pattern: /верблюд|camel/i,
    reason: "Верблюд не имеет раздвоенного копыта (Лев. 11:4).",
  },
  {
    pattern: /кревет|миди|устриц|кальмар|краб|лобстер|осьминог|гребеш|раки\b|морепродукт|shrimp|squid|crab|oyster|mussel/i,
    reason: "Морепродукты без плавников и чешуи не употребляются (Лев. 11:10).",
  },
  {
    pattern: /сом\b|угор|осётр|осетр|акул|скат|белуг|catfish|eel|sturgeon/i,
    reason: "Рыба без плавников и чешуи не подходит (Лев. 11:10–12).",
  },
  {
    pattern: /орёл|орел|ястреб|сокол|сова|ворон|чайк|аист|пеликан|страус|гриф|коршун|eagle|hawk|owl|raven/i,
    reason: "Хищные и питающиеся падалью птицы исключены (Лев. 11:13–19).",
  },
  {
    pattern: /жук\b|жуки|сверчк|личинк|черв|паук|таракан|insect|beetle|worm/i,
    reason: "Насекомые и пресмыкающиеся не употребляются (Лев. 11:20–23).",
  },
  {
    pattern: /кровь|кровян|blood|падаль|мертвечин|тухл/i,
    reason: "Кровь и падаль исключены (Лев. 11:8, 39–40; 17:12).",
  },
];

const MEAT_DAIRY = {
  meat: /говяд|куриц|кури|индейк|баранин|телён|телятин|мясо|фарш|печень|рыб|судак|треск|лосос|тунец/i,
  dairy: /молок|сливк|творог|кефир|сыр|сметан|масл[оа] сливоч|йогурт|брынз/i,
};

export type PrincipleViolation = {
  source: string;
  match: string;
  reason: string;
};

/** Оставлено для совместимости с прежним названием. */
export type KosherViolation = PrincipleViolation;

export function findUnclean(text: string, source = "рецепт"): PrincipleViolation[] {
  const found: PrincipleViolation[] = [];
  for (const rule of UNCLEAN_RULES) {
    const match = text.match(rule.pattern);
    if (match) found.push({ source, match: match[0], reason: rule.reason });
  }
  return found;
}

export function checkKosherName(name: string): {
  status: "clean" | "unclean";
  reason: string | null;
} {
  const violations = findUnclean(name, "ингредиент");
  if (violations.length > 0) {
    return { status: "unclean", reason: violations[0].reason };
  }
  return { status: "clean", reason: null };
}

export function validateRecipeKosher(input: {
  title: string;
  ingredientNames: string[];
  steps?: string[];
}): { ok: boolean; violations: PrincipleViolation[]; warnings: string[] } {
  const violations: PrincipleViolation[] = [];
  violations.push(...findUnclean(input.title, "название блюда"));
  input.ingredientNames.forEach((name) => {
    violations.push(...findUnclean(name, `ингредиент «${name}»`));
  });
  if (input.steps?.length) {
    violations.push(...findUnclean(input.steps.join(" "), "описание"));
  }
  const warnings: string[] = [];
  const haystack = `${input.title} ${input.ingredientNames.join(" ")}`;
  if (MEAT_DAIRY.meat.test(haystack) && MEAT_DAIRY.dairy.test(haystack)) {
    warnings.push(
      "В составе мясо и молочное. По совету Духа пророчества стол лучше делать простым: замените мясо бобовыми или подайте молочное блюдо отдельным приёмом пищи (Законы здоровья).",
    );
  }
  return { ok: violations.length === 0, violations, warnings };
}

export const CLEAN_LABEL = "Библейский принцип питания";
/** Оставлено для совместимости. */
export const KOSHER_BADGE = CLEAN_LABEL;
