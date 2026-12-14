import { saveRecipe } from "@/lib/recipe-write";
import type { RecipePayload } from "@/lib/recipe-write";
import { getRecipeById, deleteRecipe } from "@/lib/queries";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const recipeId = Number(id);
  if (!Number.isFinite(recipeId)) {
    return Response.json({ error: "Некорректный id рецепта." }, { status: 400 });
  }
  let payload: RecipePayload;
  try {
    payload = (await request.json()) as RecipePayload;
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const existing = await getRecipeById(recipeId);
  if (!existing) {
    return Response.json({ error: "Рецепт не найден." }, { status: 404 });
  }
  const result = await saveRecipe(payload, recipeId);
  if (!result.ok) {
    return Response.json(
      { error: result.error, violations: result.violations ?? [], warnings: result.warnings ?? [] },
      { status: 400 },
    );
  }
  return Response.json({ ok: true, id: result.id, slug: result.slug });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  await ensureSeed();
  const { id } = await context.params;
  const recipeId = Number(id);
  if (!Number.isFinite(recipeId)) {
    return Response.json({ error: "Некорректный id рецепта." }, { status: 400 });
  }
  const existing = await getRecipeById(recipeId);
  if (!existing) {
    return Response.json({ error: "Рецепт не найден." }, { status: 404 });
  }
  if (!existing.isCustom) {
    return Response.json(
      { error: "Рецепты из каталога нельзя удалить — их можно отредактировать под себя." },
      { status: 400 },
    );
  }
  const result = await deleteRecipe(recipeId);
  if (!result.ok) {
    return Response.json({ error: "Не удалось удалить рецепт." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
