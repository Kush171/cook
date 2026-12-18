import RecipeForm from "@/components/RecipeForm";
import { BackLink } from "@/components/ui";
import { getIngredientsList, getProfile } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewRecipePage() {
  const userId = await requireSessionUserId();
  const [ingredients, profile] = await Promise.all([getIngredientsList(), getProfile(userId)]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <BackLink href="/recipes" label="Каталог рецептов" />
        <span className="font-display text-[15px] text-ink">Свой рецепт</span>
      </div>
      <RecipeForm ingredients={ingredients} defaultVolume={profile.vesselVolumeMl} />
    </div>
  );
}
