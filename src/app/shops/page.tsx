import ShopsClient from "@/components/ShopsClient";
import PriceCompare from "@/components/PriceCompare";
import { KosherNote } from "@/components/ui";
import { getComparisons, getPantry, getProfile } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ShopsPage() {
  const userId = await requireSessionUserId();
  const [profile, pantry, comparisons] = await Promise.all([
    getProfile(userId),
    getPantry(userId),
    getComparisons(),
  ]);
  return (
    <div className="space-y-4">
      <ShopsClient
        initialPlace={{
          name: profile.city,
          displayName: profile.city,
          lat: profile.locationLat,
          lng: profile.locationLng,
        }}
      />
      <PriceCompare comparisons={comparisons} pantryIds={pantry.map((item) => item.ingredientId)} />
      <KosherNote text="В каталоге цен только разрешённые продукты. Цены ориентировочные и редактируются вручную: точную стоимость проверяйте на сайте выбранной сети." />
    </div>
  );
}
