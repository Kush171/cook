import Link from "next/link";
import { Badge, Card, KosherNote, MacroRow, SectionTitle } from "@/components/ui";
import { CATEGORIES, DEVICES, accentOf, isBreakfastTitle } from "@/lib/constants";
import { computeRecipe, computeTargets, fmt } from "@/lib/nutrition";
import { dietAdvice, recommendRecipes, sumEntries } from "@/lib/recommend";
import {
  getCatalog,
  getDiaryEntries,
  getPlanRows,
  getProfile,
  getWater,
} from "@/lib/queries";
import { requireSessionUserId } from "@/lib/session";
import { formatDateLong, todayISO } from "@/lib/date";
import { adventistCounsels } from "@/lib/white";
import EightRemedies from "@/components/EightRemedies";
import { quoteOfTheDay } from "@/lib/quotes";
import { isPlantBased } from "@/lib/plan";
import { dedupeRecipes } from "@/lib/dedupe";
import { FOOD_PHOTOS, photoForRecipe } from "@/lib/photos";

const recipePlural = (count: number) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "рецепт";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "рецепта";
  return "рецептов";
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userId = await requireSessionUserId();
  const today = todayISO();
  const [catalogRaw, profile, entries, planRows, water] = await Promise.all([
    getCatalog(),
    getProfile(userId),
    getDiaryEntries(userId, today),
    getPlanRows(userId, today, today),
    getWater(userId, today),
  ]);
  const catalog = dedupeRecipes(catalogRaw);
  const targets = computeTargets(profile);
  const consumed = sumEntries(entries);
  const remainingKcal = Math.max(targets.kcal - consumed.kcal, 0);
  const pct = Math.min(100, Math.round((consumed.kcal / targets.kcal) * 100));
  const recommendations = recommendRecipes(catalog, consumed, targets, 3);
  const advice = dietAdvice(consumed, targets);
  const quote = quoteOfTheDay(today);
  const byId = new Map(catalog.map((recipe) => [recipe.id, recipe]));
  const todayPlan = planRows
    .filter((row) => byId.has(row.recipeId))
    .map((row) => ({ slot: row.slot, recipe: byId.get(row.recipeId)! }));
  const plantDay = todayPlan.length > 0 && todayPlan.every((item) => isPlantBased(item.recipe));
  const counsels = adventistCounsels(entries, consumed, targets);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-[#1d3529] text-[#f6f2e6] shadow-[0_22px_45px_-30px_rgba(20,35,26,0.95)]">
        <div className="absolute inset-0">
          <img
            src={FOOD_PHOTOS.hero}
            alt="Домашний растительный стол"
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#16281f]/92 via-[#16281f]/75 to-[#16281f]/30" />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#bf9440]/25 blur-3xl"
        />
        <div className="relative p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#e8e2cf] backdrop-blur">
              {formatDateLong(today)}
            </span>
            <span className="rounded-full border border-white/20 px-2.5 py-1 text-[9.5px] font-semibold text-[#d7dccd]">
              {catalog.length} рецептов
            </span>
          </div>
          <h1 className="mt-2 font-display text-[26px] leading-[1.12]">
            Мир вам, {profile.name.split(" ")[0]}
          </h1>
          <p className="mt-1 max-w-xs text-[12px] leading-snug text-[#cfd8c4]">
            Рецепты, БЖУ, дневник и магазины рядом.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/pantry"
              className="flex flex-col rounded-2xl bg-[#f6f2e6] px-3 py-2.5 text-[#1d3529] transition-transform active:scale-[0.98]"
            >
              <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#6f7a63]">Подбор</span>
              <span className="mt-0.5 text-[13px] font-semibold">🧺 Что есть дома</span>
            </Link>
            <Link
              href="/recipes"
              className="flex flex-col rounded-2xl bg-white/10 px-3 py-2.5 text-[#f6f2e6] backdrop-blur transition-colors hover:bg-white/15"
            >
              <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#b9c4ae]">Каталог</span>
              <span className="mt-0.5 text-[13px] font-semibold">🍲 Все рецепты</span>
            </Link>
            <Link
              href="/plan"
              className="flex flex-col rounded-2xl bg-white/10 px-3 py-2.5 text-[#f6f2e6] backdrop-blur transition-colors hover:bg-white/15"
            >
              <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#b9c4ae]">Неделя</span>
              <span className="mt-0.5 text-[13px] font-semibold">📅 План питания</span>
            </Link>
            <Link
              href="/diary"
              className="flex flex-col rounded-2xl bg-white/10 px-3 py-2.5 text-[#f6f2e6] backdrop-blur transition-colors hover:bg-white/15"
            >
              <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#b9c4ae]">Сегодня</span>
              <span className="mt-0.5 text-[13px] font-semibold">✎ Дневник и вода</span>
            </Link>
          </div>
        </div>
      </section>

      <Link
        href="/budget"
        className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.99]"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold-soft text-[19px]">🧮</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Бюджет</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-ink">
            На что потратить: план питания на неделю и на день
          </span>
        </span>
        <span aria-hidden className="pr-1 text-muted">→</span>
      </Link>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Калории сегодня
            </p>
            <p className="mt-1 font-display text-[34px] leading-none text-ink tabular">
              {fmt(remainingKcal)}
              <span className="ml-1 font-sans text-[13px] font-medium text-muted">ккал осталось</span>
            </p>
            <p className="mt-1.5 text-[12px] text-muted">
              Съедено {fmt(consumed.kcal)} из {fmt(targets.kcal)} ккал ·{" "}
              {fmt(consumed.kj)} кДж
            </p>
          </div>
          <div
            className="relative grid h-[74px] w-[74px] shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(#2f4a3a ${pct}%, #eee9dc ${pct}% 100%)`,
            }}
          >
            <div className="grid h-[56px] w-[56px] place-items-center rounded-full bg-surface">
              <span className="tabular text-[13px] font-semibold text-ink">{pct}%</span>
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          <MacroRow label="Белки" value={consumed.protein} target={targets.protein} />
          <MacroRow label="Жиры" value={consumed.fat} target={targets.fat} tone="gold" />
          <MacroRow label="Углеводы" value={consumed.carbs} target={targets.carbs} tone="clay" />
          <MacroRow label="Клетчатка" value={consumed.fiber} target={targets.fiber} tone="ocean" />
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
          <Link href={`/diary?date=${today}`} className="text-[13px] font-semibold text-moss">
            Открыть дневник →
          </Link>
          <span className="text-muted">·</span>
          <span className="text-[12px] text-muted">{entries.length} записей</span>
        </div>
      </Card>

      <section className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              План на сегодня
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Два основных приёма пищи · интервал 5–6 часов
            </p>
          </div>
          <Link href="/plan" className="shrink-0 text-[12px] font-semibold text-moss">
            Неделя →
          </Link>
        </div>
        {todayPlan.length === 0 ? (
          <div className="mt-2 rounded-2xl bg-[#fbf8f0] px-3 py-2.5">
            <p className="text-[12px] leading-snug text-muted">
              План на сегодня не составлен. Подберём блюда по принципам здоровья и вашим нормам.
            </p>
            <Link href="/plan" className="mt-1.5 inline-block text-[12px] font-semibold text-moss">
              Составить план →
            </Link>
          </div>
        ) : (
          <div className="mt-2 space-y-1.5">
            {todayPlan.map((item) => (
              <Link
                key={item.slot}
                href={`/recipes/${item.recipe.slug}`}
                className="flex items-center gap-2.5 rounded-2xl border border-line bg-[#fdfbf5] px-2.5 py-2"
              >
                <span className="text-[17px]" aria-hidden>
                  {item.recipe.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[9.5px] uppercase tracking-wide text-muted">
                    {item.slot === "breakfast" ? "Завтрак" : item.slot === "lunch" ? "Обед" : "Лёгкий ужин"}
                  </span>
                  <span className="block truncate text-[12.5px] font-medium text-ink">
                    {item.recipe.title}
                  </span>
                </span>
                {isPlantBased(item.recipe) ? (
                  <span className="shrink-0 rounded-full bg-moss-soft px-1.5 py-0.5 text-[9px] font-semibold text-moss">
                    🌿
                  </span>
                ) : null}
              </Link>
            ))}
            {plantDay ? (
              <p className="text-[10.5px] font-semibold text-moss">
                Сегодня полностью растительный день — так держать.
              </p>
            ) : null}
          </div>
        )}
        <div className="mt-2.5 flex items-center gap-2 border-t border-line pt-2.5">
          <span className="text-[12px]" aria-hidden>
            💧
          </span>
          <div className="flex-1">
            <p className="text-[11.5px] font-medium text-ink">Вода: {water} из 8 стаканов</p>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#eee9dc]">
              <div
                className="h-full rounded-full bg-[#2b5566]"
                style={{ width: `${Math.min(100, Math.round((water / 8) * 100))}%` }}
              />
            </div>
          </div>
          <Link href="/diary" className="shrink-0 text-[11.5px] font-semibold text-moss">
            + стакан
          </Link>
        </div>
      </section>

      <section>
        <SectionTitle
          title="На чём готовим?"
          hint="Мультиварка, кастрюля или сковорода — подбор рецептов под вашу технику"
          action={
            <Link href="/recipes" className="text-[12.5px] font-semibold text-moss">
              Все
            </Link>
          }
        />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {DEVICES.map((device) => (
            <Link
              key={device.key}
              href={`/recipes?device=${device.key}`}
              className="chip shrink-0 py-2.5"
            >
              <span aria-hidden>{device.emoji}</span>
              {device.label}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle
          title="Под ваш день"
          hint={counsels[0] ?? advice[0]}
          action={
            <Link href="/recipes" className="text-[12.5px] font-semibold text-moss">
              Каталог
            </Link>
          }
        />
        <div className="space-y-2.5">
          {recommendations.map(({ recipe, perServing, reason }) => {
            const accent = accentOf(recipe.accent);
            return (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.slug}`}
                className="card group flex items-center gap-3 p-2.5 transition-transform active:scale-[0.995]"
              >
                <span className="relative h-[64px] w-[64px] shrink-0 overflow-hidden rounded-[16px] bg-[#e7e4d8]">
                  <img
                    src={photoForRecipe(recipe)}
                    alt={`${recipe.title} — фотография блюда`}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-1 left-1 grid h-5 w-5 place-items-center rounded-md bg-black/45 text-[10px] text-white backdrop-blur-sm">
                    {recipe.emoji}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[16px] text-ink">
                    {recipe.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-muted">{reason}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="moss">{fmt(perServing.kcal)} ккал</Badge>
                    <Badge tone="line">Б {fmt(perServing.protein)}</Badge>
                    <Badge tone="line">Кл {fmt(perServing.fiber)}</Badge>
                  </span>
                </span>
                <span aria-hidden className="pr-1 text-muted">
                  →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-soft text-[19px]">🧺</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[16px] text-ink">Что приготовить из того, что есть</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Отметьте продукты на кухне — покажем блюда, где всё есть, и сколько нужно докупить.
            </p>
            <Link href="/pantry" className="mt-2 inline-block text-[12.5px] font-semibold text-moss">
              Подобрать блюдо →
            </Link>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Разделы"
          hint="Завтрак, первое, второе, выпечка, смузи — и «Прочее»: салаты, закуски и каши, которые не вписываются в эти разделы"
        />
        <div className="grid grid-cols-2 gap-2.5">
          {CATEGORIES.map((category) => {
            const count =
              category.key === "breakfast"
                ? catalog.filter(
                    (recipe) => isBreakfastTitle(recipe.title) || recipe.category === "breakfast",
                  ).length
                : catalog.filter((recipe) => recipe.category === category.key).length;
            return (
              <Link
                key={category.key}
                href={`/recipes?category=${category.key}`}
                className="card-flat group flex cursor-pointer items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#c9c4b3] hover:shadow-[0_8px_18px_-12px_rgba(24,39,32,0.55)] active:scale-[0.99]"
                aria-label={`Открыть раздел «${category.label}» — ${count} рецептов`}
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-soft text-[19px] transition-transform group-hover:scale-110">
                  {category.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-ink">
                    {category.label}
                  </span>
                  <span className="block text-[11.5px] text-muted">{count} {recipePlural(count)}</span>
                </span>
                <span aria-hidden className="ml-auto text-[13px] text-muted transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Link>
            );
          })}
        </div>
        <p className="mt-2 text-[10.5px] leading-snug text-muted">
          Завтрак — блюда, подходящие утру (каши, овсянка, оладьи, сырники, свежие фрукты, смузи). «Прочее» — салаты, закуски, каши и десерты, которые не входят в другие разделы.
        </p>
      </section>

      <section className="rounded-[26px] border border-line bg-[#f2eee0] p-4">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gold-soft text-[15px]">📖</span>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d6a3c]">
            Дух пророчества · Э. Уайт
          </p>
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-muted">
          Короткая выдержка — «{quote.text.slice(0, 120)}{quote.text.length > 120 ? "…" : ""}». По кнопке откроется полный контекст, принципы и ссылки на источник.
        </p>
        <details className="group mt-2.5">
          <summary className="btn-ghost inline-block cursor-pointer list-none text-[12.5px] font-semibold text-moss">
            По Духу пророчества — подробнее
            <span aria-hidden className="ml-1 text-[11px] transition-transform group-open:rotate-90">→</span>
          </summary>
          <div className="mt-3 border-t border-[#e6decb] pt-3">
            <p className="font-display text-[15.5px] leading-snug text-ink">«{quote.text}»</p>
            <p className="mt-1.5 text-[11px] text-muted">
              <a href={quote.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-dotted">
                {quote.sourceLabel}
              </a>
            </p>
            <Link href="/principles" className="mt-2.5 inline-block text-[12.5px] font-semibold text-moss">
              Все принципы здоровья →
            </Link>
          </div>
        </details>
      </section>

      <section>
        <SectionTitle
          title="Восемь природных средств"
          hint="Основа здорового образа жизни в понимании адвентистов седьмого дня"
          action={
            <Link href="/principles" className="text-[12.5px] font-semibold text-moss">
              Подробнее
            </Link>
          }
        />
        <EightRemedies />
      </section>

      <Card className="p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-moss-soft text-[18px]">
            🌿
          </span>
          <div className="min-w-0">
            <p className="font-display text-[16px] text-ink">Библейский принцип питания</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Не используем свинину, кролика, сома, морепродукты без чешуи, кровь и падаль. Основа
              стола — злаки, овощи, фрукты, бобовые и орехи. Проверка идёт при каждом сохранении.
            </p>
            <Link href="/recipes" className="mt-2 inline-block text-[12.5px] font-semibold text-moss">
              Смотреть рецепты →
            </Link>
          </div>
        </div>
      </Card>

      <KosherNote text="Рецепты оцениваются по советам Э. Уайт: растительный стол, цельные злаки, умеренность в сахаре, соли и специях, без чая, кофе и алкоголя (Законы здоровья, Основы здорового питания)." />
    </div>
  );
}
