import PantryClient from "@/components/PantryClient";
import { matchPantry } from "@/lib/pantry";
import { getCatalog, getIngredientsList, getPantry } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PantryPage() {
  const userId = await requireSessionUserId();
  const [ingredients, pantry, catalog] = await Promise.all([
    getIngredientsList(),
    getPantry(userId),
    getCatalog(),
  ]);
  const matches = matchPantry(catalog, pantry, { limit: 40 });

  const recipesById = Object.fromEntries(
    catalog.map((recipe) => [
      recipe.id,
      {
        category: recipe.category,
        kind: recipe.kind,
        items: recipe.items,
        slug: recipe.slug,
        title: recipe.title,
        emoji: recipe.emoji,
      },
    ]),
  );

  return (
    <PantryClient
      ingredients={ingredients}
      pantry={pantry.map((item) => item.ingredientId)}
      matches={matches}
      recipesById={recipesById}
    />
  );
}
