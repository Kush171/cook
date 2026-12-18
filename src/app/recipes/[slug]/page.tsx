import { notFound } from "next/navigation";
import RecipeDetail from "@/components/RecipeDetail";
import { computeTargets } from "@/lib/nutrition";
import { getPriceRows, getProfile, getRecipeBySlug } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RecipePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const userId = await requireSessionUserId();
  const { slug } = await params;
  const [recipe, profile, prices] = await Promise.all([
    getRecipeBySlug(slug),
    getProfile(userId),
    getPriceRows(),
  ]);
  if (!recipe) notFound();

  return (
    <RecipeDetail
      recipe={recipe}
      targets={computeTargets(profile)}
      defaultVolume={profile.vesselVolumeMl}
      kitchenTools={profile.kitchenTools}
      customKitchenTools={profile.customKitchenTools}
      prices={prices}
    />
  );
}
