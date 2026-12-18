import BudgetClient from "@/components/BudgetClient";
import { KosherNote } from "@/components/ui";
import { recipeCost } from "@/lib/budget";
import { getCatalog, getProfile } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";
import { todayISO } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function BudgetPage() {
  const userId = await requireSessionUserId();
  const [catalog, profile] = await Promise.all([getCatalog(), getProfile(userId)]);
  const summaries = catalog
    .map(recipeCost)
    .filter((s) => s.perServingKcal > 0 && s.perServingCost >= 0);
  return (
    <div className="space-y-4">
      <BudgetClient
        summaries={summaries}
        defaultMealsPerDay={profile.mealsPerDay}
        startISO={todayISO()}
      />
      <KosherNote text="Бюджет считается по одной порции основного блюда. Цены — усреднённые по каталогу продуктов (₽/100 г). Для недели каждое блюдо используется не более одного раза." />
    </div>
  );
}
