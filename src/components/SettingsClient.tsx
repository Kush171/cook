"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import PlacePicker from "@/components/PlacePicker";
import type { SelectedPlace } from "@/components/PlacePicker";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { KITCHEN_TOOLS } from "@/lib/equipment";
import type { CustomKitchenTool } from "@/lib/equipment";
import { Badge } from "@/components/ui";

type CurrentUser = {
  name: string;
  email: string;
  avatarUrl: string | null;
  emailVerifiedAt: string | null;
} | null;

type Props = {
  initial: {
    name: string;
    sex: string;
    age: number;
    heightCm: number;
    weightKg: number;
    activity: string;
    goal: string;
    targetWeightKg: number;
    weeklyPace: number;
    city: string;
    locationLat: number;
    locationLng: number;
    kitchenTools: string[];
    customKitchenTools: CustomKitchenTool[];
    mealsPerDay: number;
    vesselVolumeMl: number;
  };
  user: CurrentUser;
  backend: string;
  displayName: string;
};

const MEAL_PRESETS = [
  { value: 2, label: "2 приёма", hint: "основные, как учит Э. Уайт" },
  { value: 3, label: "3 приёма", hint: "с перекусом" },
  { value: 4, label: "4 приёма", hint: "дробно" },
  { value: 5, label: "5+", hint: "частые небольшие" },
];

const VESSEL_PRESETS = [2000, 3000, 4000, 5000, 6000];

const TABS = [
  { key: "account", label: "Аккаунт", icon: "👤" },
  { key: "profile", label: "Данные", icon: "🩺" },
  { key: "tools", label: "Техника", icon: "🧰" },
  { key: "place", label: "Место", icon: "📍" },
  { key: "mode", label: "Режим", icon: "🍽️" },
] as const;

const ACTIVITIES = [
  { key: "low", label: "Мало движения" },
  { key: "medium", label: "Умеренно" },
  { key: "high", label: "Активно" },
  { key: "athlete", label: "Спорт каждый день" },
];

const GOALS = [
  { key: "lose", label: "Снизить вес" },
  { key: "maintain", label: "Удержать результат" },
  { key: "gain", label: "Набрать массу" },
];

type TabKey = (typeof TABS)[number]["key"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

function EmailVerificationCard({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(false);

  const resend = async () => {
    setMessage(null);
    setBusy(true);
    setCooldown(false);
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST" });
      const data = (await response.json()) as { error?: string; sent?: boolean; cooldown?: boolean; alreadyVerified?: boolean };
      if (!response.ok) throw new Error(data.error ?? "Не удалось отправить письмо.");
      if (data.cooldown) {
        setCooldown(true);
        setMessage("Письмо уже отправлено — подождите минуту.");
      } else if (data.alreadyVerified) {
        setMessage("Почта уже подтверждена.");
        router.refresh();
      } else {
        setMessage("Код отправлен. Проверьте почту и введите его ниже.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    if (code.length !== 6) return;
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, code: code.trim() }),
      });
      const data = (await response.json()) as { error?: string; verified?: boolean };
      if (!response.ok) throw new Error(data.error ?? "Не удалось подтвердить почту.");
      setCode("");
      setMessage("Почта подтверждена — спасибо!");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-2xl border border-line bg-[#faf7ee] p-3">
      <p className="text-[12px] font-semibold text-clay">Почта не подтверждена</p>
      <p className="mt-1 text-[11px] leading-snug text-muted">
        На <span className="font-semibold">{userEmail}</span> отправится 6-значный код.
      </p>
      <form onSubmit={confirm} className="mt-2 flex items-center gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="123456"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="[0-9]{6}"
          className="field py-1.5 font-mono text-center text-[15px] tracking-[0.3em]"
        />
        <button
          type="submit"
          disabled={busy || code.length !== 6}
          className="shrink-0 rounded-full bg-moss px-3 py-2 text-[11.5px] font-semibold text-[#fbfaf2] transition-transform active:scale-[0.97] disabled:opacity-50"
        >
          Подтвердить
        </button>
      </form>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={resend}
          disabled={busy}
          className="text-[11px] font-semibold text-moss underline underline-offset-2 transition-opacity disabled:opacity-50"
        >
          {busy ? "Отправка…" : "Отправить код заново"}
        </button>
        {cooldown ? <span className="text-[10.5px] text-muted">не чаще раза в минуту</span> : null}
      </div>
      {message ? <p role="alert" className="mt-2 text-[11.5px] leading-snug text-ink">{message}</p> : null}
    </div>
  );
}

export default function SettingsClient({ initial, user, backend, displayName }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("account");
  const [place, setPlace] = useState<SelectedPlace>({
    name: initial.city,
    displayName: initial.city,
    lat: initial.locationLat,
    lng: initial.locationLng,
  });
  const [kitchenTools, setKitchenTools] = useState<string[]>(initial.kitchenTools);
  const [customTools, setCustomTools] = useState<CustomKitchenTool[]>(initial.customKitchenTools);
  const [customName, setCustomName] = useState("");
  const [toolQuery, setToolQuery] = useState("");
  const [toolGroup, setToolGroup] = useState("Все");
  const [mealsPerDay, setMealsPerDay] = useState(initial.mealsPerDay);
  const [vessel, setVessel] = useState(initial.vesselVolumeMl);
  const [profile, setProfile] = useState({
    name: initial.name,
    sex: initial.sex,
    age: String(initial.age),
    heightCm: String(initial.heightCm),
    weightKg: String(initial.weightKg),
    activity: initial.activity,
    goal: initial.goal,
    targetWeightKg: String(initial.targetWeightKg),
    weeklyPace: String(initial.weeklyPace),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const toggleTool = (key: string) =>
    setKitchenTools((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );

  const addCustomTool = () => {
    const label = customName.trim();
    if (label.length < 2) return;
    const key = `custom-${Date.now().toString(36)}`;
    setCustomTools((current) => [...current, { key, label }]);
    setKitchenTools((current) => [...current, key]);
    setCustomName("");
  };

  const filteredTools = useMemo(() => {
    const q = toolQuery.trim().toLowerCase();
    return KITCHEN_TOOLS.filter((tool) => {
      if (toolGroup === "Мои" && !kitchenTools.includes(tool.key)) return false;
      if (["Техника", "Посуда", "Инструменты"].includes(toolGroup) && tool.group !== toolGroup)
        return false;
      return !q || tool.label.toLowerCase().includes(q);
    });
  }, [toolQuery, toolGroup, kitchenTools]);

  const grouped = ["Техника", "Посуда", "Инструменты"]
    .map((group) => ({ group, tools: filteredTools.filter((tool) => tool.group === group) }))
    .filter((entry) => entry.tools.length > 0);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          sex: profile.sex,
          age: Number(profile.age),
          heightCm: Number(profile.heightCm),
          weightKg: Number(profile.weightKg),
          activity: profile.activity,
          goal: profile.goal,
          targetWeightKg: Number(profile.targetWeightKg),
          weeklyPace: Number(profile.weeklyPace),
          city: place.name,
          locationLat: place.lat,
          locationLng: place.lng,
          kitchenTools,
          customKitchenTools: customTools,
          mealsPerDay,
          vesselVolumeMl: vessel,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить настройки.");
      setMessage("Настройки сохранены. Рецепты, план, бюджет и магазины обновлены.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка сохранения.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.refresh();
    }
  };

  const stats = [
    { value: String(kitchenTools.length), label: "техники" },
    { value: String(mealsPerDay), label: "приёма" },
    { value: `${(vessel / 1000).toFixed(1).replace(".", ",")} л`, label: "посуда" },
    { value: place.name, label: "место" },
  ];

  return (
    <div className="space-y-4">
      {/* ── Паспорт ── */}
      <section
        className="relative overflow-hidden rounded-3xl p-3.5 text-[#f6f2e6]"
        style={{ background: "linear-gradient(150deg, #234136 0%, #16281f 100%)" }}
      >
        <div aria-hidden className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-gold/25 blur-3xl" />
        <div className="relative flex items-center gap-3.5">
          {user?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt="" className="h-[52px] w-[52px] rounded-full border-2 border-white/30 object-cover" />
          ) : (
            <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border-2 border-white/20 bg-[#2c4f3f] font-display text-[19px] font-bold tracking-wide text-[#e8e2cf]" aria-hidden>
              {initials(displayName)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b9c4ae]">Настройки</p>
            <h1 className="mt-0.5 truncate font-display text-[21px] leading-tight text-[#fbfaf2]">
              {displayName}
            </h1>
            <p className="mt-0.5 truncate text-[11.5px] text-[#c4cfc0]">
              {user ? user.email : "Тестовый режим — войдите, чтобы сохранить аккаунт"}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="shrink-0 rounded-full border border-white/25 px-3 py-2 text-[10.5px] font-semibold text-[#e8e2cf] transition-colors hover:bg-white/10"
            >
              Выйти
            </button>
          ) : null}
        </div>
        <div className="relative mt-2.5 grid grid-cols-4 gap-1.5 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-white/10 px-1 py-2 backdrop-blur">
              <span className="block max-w-full truncate font-display text-[15px] leading-none text-[#fbfaf2]">
                {stat.value}
              </span>
              <span className="mt-1 block text-[8px] uppercase tracking-[0.12em] text-[#b9c4ae]">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Вкладки ── */}
      <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1">
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-pressed={active}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11.5px] font-semibold transition-all ${
                active
                  ? "bg-moss text-[#fbfaf2] shadow-[0_8px_16px_-12px_rgba(23,47,38,0.9)]"
                  : "text-[#6a7a6c] hover:bg-[#f2eee0]"
              }`}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ── Контент вкладки ── */}
      <div key={tab} className="animate-fade-up space-y-4">
        {tab === "account" ? (
          <section className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-[17px] text-ink">
                <span aria-hidden>👤</span> Аккаунт
              </h2>
              <span className="rounded-full bg-[#efece0] px-2.5 py-1 text-[10.5px] font-semibold text-muted">{backend}</span>
            </div>
            {user ? (
              <div>
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-[#faf7ee] p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-moss-soft text-[13px] font-bold text-moss" aria-hidden>
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-[11.5px] text-muted">{user.email}</p>
                  </div>
                  <Link href="/profile" className="shrink-0 rounded-full bg-moss px-3 py-1.5 text-[11px] font-semibold text-[#fbfaf2]">
                    Профиль →
                  </Link>
                </div>
                {!user.emailVerifiedAt ? <EmailVerificationCard userEmail={user.email} /> : null}
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link href="/register" className="flex-1 rounded-2xl bg-moss px-4 py-3 text-center text-[13px] font-semibold text-[#fbfaf2] transition-transform active:scale-[0.98]">
                    Создать аккаунт
                  </Link>
                  <Link href="/login" className="flex-1 rounded-2xl border border-line bg-surface px-4 py-3 text-center text-[13px] font-semibold text-moss transition-colors hover:bg-[#faf7ee]">
                    Войти
                  </Link>
                </div>
                <GoogleSignInButton redirect="/settings" />
                <p className="text-[10.5px] leading-relaxed text-muted">
                  Регистрация через почту и через аккаунт Google — доступ к вашим настройкам, планам и дневнику.
                </p>
              </div>
            )}
          </section>
        ) : null}


        {tab === "profile" ? (
          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-display text-[17px] text-ink">
              <span aria-hidden>🩺</span> Данные о теле
            </h2>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              Эти данные используются в формуле Миффлина — Сан-Жеора. Профиль хранит только отображение сохранённых значений.
            </p>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Как вас называть</span>
              <input
                value={profile.name}
                onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                className="field"
                maxLength={60}
              />
            </label>
            <div className="mt-3">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Пол</span>
              <div className="flex gap-2">
                {[
                  { key: "female", label: "Женский" },
                  { key: "male", label: "Мужской" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setProfile({ ...profile, sex: item.key })}
                    className={`chip flex-1 justify-center ${profile.sex === item.key ? "chip-active" : ""}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {[
                { key: "age", label: "Возраст" },
                { key: "heightCm", label: "Рост, см" },
                { key: "weightKg", label: "Вес, кг" },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-muted">{field.label}</span>
                  <input
                    value={profile[field.key as "age" | "heightCm" | "weightKg"]}
                    onChange={(event) => setProfile({ ...profile, [field.key]: event.target.value })}
                    inputMode="decimal"
                    className="field tabular"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Активность</span>
              <div className="flex flex-wrap gap-2">
                {ACTIVITIES.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setProfile({ ...profile, activity: item.key })}
                    className={`chip ${profile.activity === item.key ? "chip-active" : ""}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <span className="mb-1 block text-[11.5px] font-semibold text-muted">Цель</span>
              <div className="flex flex-wrap gap-2">
                {GOALS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setProfile({ ...profile, goal: item.key })}
                    className={`chip ${profile.goal === item.key ? "chip-active" : ""}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">Целевой вес, кг</span>
                <input
                  value={profile.targetWeightKg}
                  onChange={(event) => setProfile({ ...profile, targetWeightKg: event.target.value })}
                  inputMode="decimal"
                  className="field tabular"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11.5px] font-semibold text-muted">Темп, кг/нед</span>
                <input
                  value={profile.weeklyPace}
                  onChange={(event) => setProfile({ ...profile, weeklyPace: event.target.value })}
                  inputMode="decimal"
                  className="field tabular"
                />
              </label>
            </div>
            <p className="mt-3 rounded-2xl bg-moss-soft/50 px-3 py-2.5 text-[11px] leading-snug text-[#3f5a48]">
              Значения применяются к нормам БЖУ, калориям и рекомендациям сразу после сохранения.
            </p>
          </section>
        ) : null}

        {tab === "tools" ? (
          <section className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-[17px] text-ink">
                  <span aria-hidden>🧰</span> Кухонная техника
                </h2>
                <p className="mt-1 text-[11px] leading-snug text-muted">
                  Отметьте, что есть — рецепты подскажут замену и пересчитают время.
                </p>
              </div>
              <Badge tone="moss">{kitchenTools.length} шт.</Badge>
            </div>
            <input
              value={toolQuery}
              onChange={(event) => setToolQuery(event.target.value)}
              placeholder="Поиск: миксер, аэрогриль, форма, блендер…"
              className="field mt-2.5 py-2.5 text-[12.5px]"
              aria-label="Поиск техники"
            />
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {["Все", "Мои", "Техника", "Посуда", "Инструменты"].map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setToolGroup(group)}
                  className={`chip shrink-0 px-2.5 py-1.5 text-[11px] ${toolGroup === group ? "chip-active" : ""}`}
                >
                  {group}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-3">
              {grouped.map(({ group, tools }) => (
                <div key={group}>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {group} · {tools.length}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {tools.map((tool) => {
                      const active = kitchenTools.includes(tool.key);
                      return (
                        <button
                          key={tool.key}
                          type="button"
                          onClick={() => toggleTool(tool.key)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-moss bg-moss text-[#fbfaf2]"
                              : "border-line bg-surface text-[#536056] hover:border-moss/40"
                          }`}
                        >
                          <span aria-hidden>{tool.emoji}</span>
                          {tool.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {grouped.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3 py-3 text-[11.5px] text-muted">
                  Не найдено. Добавьте свой инструмент ниже.
                </p>
              ) : null}
              {customTools.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Мои инструменты
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {customTools.map((tool) => {
                      const active = kitchenTools.includes(tool.key);
                      return (
                        <button
                          key={tool.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTool(tool.key)}
                          className={`rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                            active ? "border-moss bg-moss text-[#fbfaf2]" : "border-line bg-surface text-[#536056]"
                          }`}
                        >
                          🧰 {tool.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <input
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="Свой инструмент, например пресс для тофу"
                className="field py-2 text-[12px]"
                maxLength={50}
                aria-label="Новый инструмент"
              />
              <button type="button" onClick={addCustomTool} className="btn-ghost px-3 py-2 text-[12px]">
                + Добавить
              </button>
            </div>
          </section>
        ) : null}

        {tab === "place" ? (
          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-display text-[17px] text-ink">
              <span aria-hidden>📍</span> Где искать магазины
            </h2>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              Поддерживаются города, районные центры, станицы, сёла и посёлки.
            </p>
            <div className="mt-2.5">
              <PlacePicker value={place} onChange={setPlace} label="Населённый пункт" />
            </div>
          </section>
        ) : null}

        {tab === "mode" ? (
          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-display text-[17px] text-ink">
              <span aria-hidden>🍽️</span> Режим питания
            </h2>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              Рекомендация — два полноценных приёма с промежутком 5–6 часов. Можно выбрать и больше.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {MEAL_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={mealsPerDay === preset.value}
                  onClick={() => setMealsPerDay(preset.value)}
                  className={`rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                    mealsPerDay === preset.value
                      ? "border-moss bg-moss-soft/60"
                      : "border-line bg-[#fdfcf8] hover:border-moss/40"
                  }`}
                >
                  <span className="block text-[12.5px] font-semibold text-ink">{preset.label}</span>
                  <span className="block text-[10px] text-muted">{preset.hint}</span>
                </button>
              ))}
            </div>
            <div className="mt-3">
              <p className="mb-1.5 text-[11px] font-semibold text-muted">Объём посуды по умолчанию</p>
              <div className="flex flex-wrap gap-2">
                {VESSEL_PRESETS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={vessel === value}
                    onClick={() => setVessel(value)}
                    className={`chip ${vessel === value ? "chip-active" : ""}`}
                  >
                    {(value / 1000).toFixed(1).replace(".", ",")} л
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </div>

      {/* ── Липкая панель сохранения ── */}
      <div className="sticky bottom-[88px] z-20">
        <div className="flex flex-col gap-1.5 rounded-[20px] border border-line bg-surface/95 p-2.5 shadow-[0_16px_36px_-18px_rgba(29,42,34,0.55)] backdrop-blur">
          <button type="button" onClick={() => void save()} disabled={busy} className="btn-primary w-full">
            {busy ? "Сохраняем…" : "Сохранить настройки"}
          </button>
          {message ? (
            <p className="text-center text-[11.5px] font-semibold text-moss">{message}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
