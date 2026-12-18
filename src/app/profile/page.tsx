import ProfileClient from "@/components/ProfileClient";
import Link from "next/link";
import { quoteOfTheDay } from "@/lib/quotes";
import { todayISO } from "@/lib/date";
import { Card, KosherNote } from "@/components/ui";
import { computeTargets } from "@/lib/nutrition";
import { getProfile, getWeightLogs } from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const userId = await requireSessionUserId();
  const [profile, weightLogs] = await Promise.all([getProfile(userId), getWeightLogs(userId, 8)]);
  const targets = computeTargets(profile);
  return (
    <div className="space-y-4">
      <ProfileClient
        profile={{
          name: profile.name,
          sex: profile.sex,
          age: profile.age,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          activity: profile.activity,
          goal: profile.goal,
          vesselVolumeMl: profile.vesselVolumeMl,
          targetWeightKg: profile.targetWeightKg,
          weeklyPace: profile.weeklyPace,
          mealsPerDay: profile.mealsPerDay,
          city: profile.city,
          locationLat: profile.locationLat,
          locationLng: profile.locationLng,
          kitchenTools: profile.kitchenTools,
          customKitchenTools: profile.customKitchenTools,
        }}
        targets={targets}
        weightLogs={weightLogs}
      />
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-soft text-[18px]">
            📖
          </span>
          <div className="min-w-0">
            <p className="font-display text-[16px] text-ink">Принципы здоровья</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Два приёма пищи, 5–6 часов между ними, вода между едой, простой растительный стол и
              умеренность.
            </p>
            {(() => {
              const todayQuote = quoteOfTheDay(todayISO());
              return (
                <>
                  <blockquote className="mt-2 rounded-xl border border-line bg-[#fffdf6] px-3 py-2 font-display text-[13px] leading-snug text-ink">
                    «{todayQuote.text}»
                  </blockquote>
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    <a
                      href={todayQuote.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-dotted"
                    >
                      {todayQuote.sourceLabel}
                    </a>
                  </p>
                </>
              );
            })()}
            <Link href="/principles" className="mt-2 inline-block text-[12.5px] font-semibold text-moss">
              Открыть принципы →
            </Link>
          </div>
        </div>
      </Card>

      <KosherNote />
    </div>
  );
}
