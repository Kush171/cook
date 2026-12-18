import { notFound } from "next/navigation";
import RecipeForm from "@/components/RecipeForm";
import { BackLink } from "@/components/ui";
import { getIngredientsList, getProfile, getRecipeBySlug } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const userId = await requireSessionUserId();
  const { slug } = await params;
  const [recipe, ingredients, profile] = await Promise.all([
    getRecipeBySlug(slug),
    getIngredientsList(),
    getProfile(userId),
  ]);
  if (!recipe) notFound();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <BackLink href={`/recipes/${recipe.slug}`} label={recipe.title} />
        <span className="shrink-0 font-display text-[15px] text-ink">Редактирование</span>
      </div>
      <RecipeForm ingredients={ingredients} recipe={recipe} defaultVolume={profile.vesselVolumeMl} />
    </div>
  );
}
