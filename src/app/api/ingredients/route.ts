import { addIngredient } from "@/lib/recipe-write";
import { INGREDIENT_CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: {
    name?: string;
    category?: string;
    unit?: string;
    kcal?: number;
    protein?: number;
    fat?: number;
    carbs?: number;
    fiber?: number;
    pieceWeightG?: number | null;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const category = INGREDIENT_CATEGORIES.find((item) => item === body.category) ?? "Прочее";
  const result = await addIngredient({ ...body, category });
  if (!result.ok) {
    return Response.json(
      { error: result.error, violations: result.violations ?? [] },
      { status: 400 },
    );
  }
  return Response.json({ ok: true, ingredient: result.ingredient }, { status: 201 });
}
