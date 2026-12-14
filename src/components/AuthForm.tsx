"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import GoogleSignInButton from "@/components/GoogleSignInButton";

type Props = {
  mode: "register" | "login";
};

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { firstName, lastName, email, password }
            : { email, password },
        ),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось выполнить действие.");
      router.push(mode === "register" ? "/settings" : "/");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-3xl border border-line p-6 text-[#f6f2e6]"
        style={{ background: "linear-gradient(160deg, #234136 0%, #172f26 100%)" }}
      >
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#b9c4ae]">
          {mode === "register" ? "Простая пища" : "С возвращением"}
        </p>
        <h1 className="mt-2 font-display text-[26px] leading-tight text-[#fbfaf2]">
          {mode === "register" ? "Создайте аккаунт" : "Войдите в аккаунт"}
        </h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#d3dcc9]">
          {mode === "register"
            ? "Имя, фамилия, email и пароль — ваш профиль, настройки кухни и доступ к сохранённым данным."
            : "Введите email и пароль, чтобы продолжить."}
        </p>
      </div>

      <form onSubmit={submit} className="card p-5">
        {mode === "register" ? (
          <div className="mb-3 grid grid-cols-2 gap-2 max-sm:grid-cols-1">
            <div>
              <label htmlFor="auth-first-name" className="mb-1.5 block text-[11px] font-semibold text-muted">Имя</label>
              <input
                id="auth-first-name"
                name="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Например, Мария"
                autoComplete="given-name"
                maxLength={40}
                required
                className="field py-3"
              />
            </div>
            <div>
              <label htmlFor="auth-last-name" className="mb-1.5 block text-[11px] font-semibold text-muted">Фамилия</label>
              <input
                id="auth-last-name"
                name="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Например, Иванова"
                autoComplete="family-name"
                maxLength={40}
                required
                className="field py-3"
              />
            </div>
          </div>
        ) : null}
        <div className="mb-3">
          <label htmlFor="auth-email" className="mb-1.5 block text-[11px] font-semibold text-muted">Email</label>
          <input
            id="auth-email"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="field py-3"
          />
        </div>
        <div className="mb-4">
          <label htmlFor="auth-password" className="mb-1.5 block text-[11px] font-semibold text-muted">
            Пароль {mode === "register" ? "(мин. 8 символов)" : ""}
          </label>
          <input
            id="auth-password"
            type="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "register" ? "••••••••" : "Ваш пароль"}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength={mode === "register" ? 8 : undefined}
            required
            className="field py-3"
          />
        </div>
        {message ? (
          <p role="alert" className="mb-3 rounded-xl border border-[#f0c8b5] bg-[#fbe9e0] px-3 py-2.5 text-[12.5px] font-medium text-clay">
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={busy} className="btn-primary w-full text-[14px]">
          {busy ? "Подождите…" : mode === "register" ? "Создать аккаунт" : "Войти"}
        </button>
      </form>

      <div className="flex items-center gap-3 px-1" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">или</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleSignInButton redirect={mode === "register" ? "/settings" : "/"} />

      <p className="text-center text-[12px] text-muted">
        {mode === "register" ? (
          <>
            Уже есть аккаунт?{" "}
            <Link href="/login" className="font-semibold text-moss">Войти</Link>
          </>
        ) : (
          <>
            Нет аккаунта?{" "}
            <Link href="/register" className="font-semibold text-moss">Создать аккаунт</Link>
          </>
        )}
      </p>
    </div>
  );
}
