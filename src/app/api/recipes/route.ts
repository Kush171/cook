import { getCatalog } from "@/lib/queries";
import { saveRecipe } from "@/lib/recipe-write";
import type { RecipePayload } from "@/lib/recipe-write";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalog();
  return Response.json({ recipes: catalog });
}

export async function POST(request: Request) {
  let payload: RecipePayload;
  try {
    payload = (await request.json()) as RecipePayload;
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const result = await saveRecipe(payload);
  if (!result.ok) {
    return Response.json(
      { error: result.error, violations: result.violations ?? [], warnings: result.warnings ?? [] },
      { status: 400 },
    );
  }
  return Response.json({ ok: true, id: result.id, slug: result.slug }, { status: 201 });
}
