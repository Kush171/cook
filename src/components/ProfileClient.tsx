import { computeTargets, fmt } from "@/lib/nutrition";
import type { Targets } from "@/lib/nutrition";
import { relativeDayLabel } from "@/lib/date";
import Link from "next/link";
import type { CustomKitchenTool } from "@/lib/equipment";

type ProfileView = {
  name: string;
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  vesselVolumeMl: number;
  targetWeightKg: number;
  weeklyPace: number;
  mealsPerDay: number;
  city: string;
  locationLat: number;
  locationLng: number;
  kitchenTools: string[];
  customKitchenTools: CustomKitchenTool[];
};

type WeightLog = { id: number; logDate: string; weightKg: number };

const ACTIVITY_LABEL: Record<string, string> = {
  low: "Мало движения",
  medium: "Умеренно",
  high: "Активно",
  athlete: "Спорт каждый день",
};

const GOAL_LABEL: Record<string, string> = {
  lose: "Снизить вес",
  maintain: "Удержать результат",
  gain: "Набрать массу",
};

const SEX_LABEL: Record<string, string> = {
  female: "Женский",
  male: "Мужской",
};

export default function ProfileClient({
  profile,
  targets,
  weightLogs = [],
}: {
  profile: ProfileView;
  targets: Targets;
  weightLogs?: WeightLog[];
}) {

  const preview = computeTargets({
    sex: profile.sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activity: profile.activity,
    goal: profile.goal,
    targetWeightKg: profile.targetWeightKg,
    weeklyPace: profile.weeklyPace,
  });

  const goalDirection =
    profile.goal === "lose"
      ? "дефицит"
      : profile.goal === "gain"
        ? "профицит"
        : "поддержание";
  const currentWeight = profile.weightKg;
  const targetWeight = profile.targetWeightKg;
  const pace = profile.weeklyPace;
  const delta = Math.abs(currentWeight - targetWeight);
  const weeks = pace > 0 ? Math.ceil(delta / pace) : 0;
  const latestWeight = weightLogs[0]?.weightKg ?? currentWeight;
  const firstWeight = weightLogs[weightLogs.length - 1]?.weightKg ?? latestWeight;
  const trend = Math.round((latestWeight - firstWeight) * 10) / 10;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[22px] leading-tight text-ink">{profile.name}</h1>
        <Link
          href="/settings"
          className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-moss"
        >
          ⚙ Данные
        </Link>
      </div>

      <section className="card p-4">
        <h2 className="font-display text-[18px] text-ink">Сохранённые данные</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            { label: "Пол", value: SEX_LABEL[profile.sex] ?? profile.sex },
            { label: "Возраст", value: `${fmt(profile.age, 0)} лет` },
            { label: "Рост", value: `${fmt(profile.heightCm, 0)} см` },
            { label: "Вес", value: `${fmt(profile.weightKg, 1)} кг` },
            { label: "Активность", value: ACTIVITY_LABEL[profile.activity] ?? profile.activity },
            { label: "Цель", value: GOAL_LABEL[profile.goal] ?? profile.goal },
            { label: "Целевой вес", value: `${fmt(profile.targetWeightKg, 1)} кг` },
            { label: "Темп", value: `${fmt(profile.weeklyPace, 1)} кг/нед` },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-line bg-[#fbf8f0] px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wide text-muted">{item.label}</p>
              <p className="mt-0.5 text-[13px] font-semibold text-ink">{item.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-2xl bg-moss-soft/60 px-3.5 py-2.5 text-[11.5px] leading-snug text-[#3f5a48]">
          <p className="font-semibold text-ink">
            {profile.goal === "maintain"
              ? "Поддержание веса: калории равны расходу"
              : `${goalDirection} ${fmt(pace, 1)} кг в неделю`}
          </p>
          <p className="mt-0.5">
            {profile.goal === "maintain"
              ? "Белка достаточно 1,5 г на кг веса, рацион сбалансирован."
              : `До цели ${fmt(delta, 1)} кг — примерно ${weeks} ${weeks === 1 ? "неделя" : weeks < 5 ? "недели" : "недель"} при выбранном темпе.`}
          </p>
          <p className="mt-0.5 tabular">
            Норма: {fmt(preview.kcal)} ккал · Б {fmt(preview.protein)} · Ж {fmt(preview.fat)} · У {fmt(preview.carbs)} · клетчатка {fmt(targets.fiber)}
          </p>
        </div>
        <p className="mt-3 text-[11.5px] leading-snug text-muted">
          Изменить данные можно в{" "}
          <Link href="/settings" className="font-semibold text-moss underline">
            настройках → Данные
          </Link>
          .
        </p>
      </section>

      <section className="card p-4">
        <h2 className="font-display text-[18px] text-ink">Вес и прогресс</h2>
        <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
          Сохранённые записи веса — раз в неделю в одно и то же время.
        </p>
        {weightLogs.length > 0 ? (
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="text-muted">
                Старт {fmt(firstWeight, 1)} кг → сейчас {fmt(latestWeight, 1)} кг
              </span>
              <span
                className={`font-semibold tabular ${
                  trend === 0 ? "text-muted" : (profile.goal === "lose" ? trend < 0 : trend > 0) ? "text-moss" : "text-clay"
                }`}
              >
                {trend > 0 ? "+" : ""}
                {fmt(trend, 1)} кг
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {weightLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">{relativeDayLabel(log.logDate)}</span>
                  <span className="font-medium text-ink tabular">{fmt(log.weightKg, 1)} кг</span>
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[10.5px] text-muted">
              {profile.goal === "maintain"
                ? "Цель — удержать результат: следите за стабильностью веса."
                : `${goalDirection} ${fmt(pace, 1)} кг/нед · до цели ${fmt(delta, 1)} кг`}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-[11.5px] text-muted">
            Пока нет записей. Записи веса видны только в журнале — сейчас нет лишних полей в профиле.
          </p>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-display text-[18px] text-ink">Ваши нормы на день</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-moss p-3 text-[#f6f2e6]">
            <p className="text-[10.5px] uppercase tracking-wide text-[#cdd7c7]">Калории</p>
            <p className="mt-0.5 font-display text-[26px] leading-none tabular">
              {fmt(preview.kcal)}
            </p>
            <p className="mt-1 text-[10.5px] text-[#cdd7c7]">≈ {fmt(preview.kcal * 4.184)} кДж</p>
          </div>
          {[
            { label: "Белки", value: preview.protein, unit: "г" },
            { label: "Жиры", value: preview.fat, unit: "г" },
            { label: "Углеводы", value: preview.carbs, unit: "г" },
          ].map((macro) => (
            <div key={macro.label} className="rounded-2xl border border-line bg-[#fbf8f0] p-3">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">{macro.label}</p>
              <p className="mt-0.5 font-display text-[22px] leading-none text-ink tabular">
                {fmt(macro.value)}
                <span className="ml-1 font-sans text-[11px] text-muted">{macro.unit}</span>
              </p>
            </div>
          ))}
          <div className="col-span-2 rounded-2xl bg-gold-soft/70 p-3">
            <p className="text-[10.5px] uppercase tracking-wide text-[#6f5a25]">Клетчатка</p>
            <p className="mt-0.5 font-display text-[22px] leading-none text-[#6f5a25] tabular">
              {fmt(targets.fiber)}
              <span className="ml-1 font-sans text-[11px]">г в день</span>
            </p>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Нормы используются в дневнике и в рекомендациях. После сохранения профиля расчёт блюд и
          подсказки обновятся автоматически. При заболеваниях согласуйте питание с врачом.
        </p>
      </section>
    </div>
  );
}
