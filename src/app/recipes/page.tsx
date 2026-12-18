import Link from "next/link";
import RecipeCatalog from "@/components/RecipeCatalog";
import { KosherNote } from "@/components/ui";
import { toRecipeCard } from "@/lib/cards";
import { dedupeRecipes } from "@/lib/dedupe";
import { getCatalog, getProfile } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";
import { DEVICES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; device?: string }>;
}) {
  const params = await searchParams;
  const userId = await requireSessionUserId();
  const [catalog, profile] = await Promise.all([getCatalog(), getProfile(userId)]);
  const cards = dedupeRecipes(catalog).map((recipe) =>
    toRecipeCard(recipe, profile.kitchenTools, profile.customKitchenTools),
  );
  const initialCategory =
    params.category === "breakfast" || cards.some((card) => card.category === params.category)
      ? (params.category as string)
      : "all";
  const initialDevice = DEVICES.some((device) => device.key === params.device)
    ? (params.device as string)
    : "all";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[22px] leading-tight text-ink">Рецепты здоровья</h1>
        <Link href="/recipes/new" className="btn-primary shrink-0 px-4 py-2 text-[12.5px]">
          + Создать
        </Link>
      </div>

      <RecipeCatalog
        key={`${initialCategory}-${initialDevice}`}
        recipes={cards}
        initialCategory={initialCategory}
        initialDevice={initialDevice}
      />

      <KosherNote text="Не используются свинина, кролик, верблюд, рыба без чешуи, моллюски, хищные птицы, насекомые и кровь (Лев. 11). Основа стола — злаки, овощи, фрукты, бобовые и орехи, как советовала Э. Уайт." />
    </div>
  );
}
