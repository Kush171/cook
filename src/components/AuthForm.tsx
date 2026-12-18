"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import GoogleSignInButton from "@/components/GoogleSignInButton";

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a13.16 13.16 0 0 1-1.67 2.37M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="m2 2 20 20" />
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    </svg>
  );
}

type Props = {
  mode: "register" | "login";
};

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    if (mode === "register" && password !== confirmPassword) {
      setMessage("Пароли не совпадают. Введите их одинаково.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { firstName, lastName, email, password, confirmPassword }
            : { email, password },
        ),
      });
      const data = (await response.json()) as { error?: string; pendingVerification?: boolean };
      if (!response.ok) throw new Error(data.error ?? "Не удалось выполнить действие.");
      if (data.pendingVerification && mode === "register") {
        setPendingEmail(email.trim().toLowerCase());
        return;
      }
      router.push(mode === "register" ? "/settings" : "/");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingEmail || !code.trim()) return;
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail, code: code.trim() }),
      });
      const data = (await response.json()) as { error?: string; verified?: boolean };
      if (!response.ok) throw new Error(data.error ?? "Не удалось подтвердить почту.");
      setPendingEmail(null);
      router.push("/settings");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    setMessage(null);
    setBusy(true);
    setResendCooldown(false);
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST" });
      const data = (await response.json()) as { error?: string; sent?: boolean; cooldown?: boolean; alreadyVerified?: boolean };
      if (!response.ok) throw new Error(data.error ?? "Не удалось отправить письмо.");
      if (data.cooldown) {
        setResendCooldown(true);
        setMessage("Письмо уже отправлено — подождите минуту.");
      } else if (data.alreadyVerified) {
        setMessage("Почта уже подтверждена.");
      } else {
        setMessage("Код отправлен на вашу почту.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  // ── Экран «Подтвердите почту» ─────────────────────────────────────────
  if (pendingEmail) {
    return (
      <div className="space-y-4">
        <div
          className="relative overflow-hidden rounded-3xl border border-line p-6 text-[#f6f2e6]"
          style={{ background: "linear-gradient(160deg, #234136 0%, #172f26 100%)" }}
        >
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#b9c4ae]">
            Проверка почты
          </p>
          <h1 className="mt-2 font-display text-[26px] leading-tight text-[#fbfaf2]">
            Подтвердите email
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#d3dcc9]">
            На <span className="font-semibold">{pendingEmail}</span> отправлена 6-значная кодовка. Введите её ниже.
          </p>
        </div>
        <form onSubmit={verifyCode} className="card p-5 space-y-3">
          <label htmlFor="verify-code" className="mb-1.5 block text-[11px] font-semibold text-muted">
            Код из письма
          </label>
          <input
            id="verify-code"
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            required
            className="field py-3 font-mono text-center text-[22px] tracking-[0.35em]"
          />
          {message ? (
            <p role="alert" className="rounded-xl border border-[#f0c8b5] bg-[#fbe9e0] px-3 py-2.5 text-[12.5px] font-medium text-clay">
              {message}
            </p>
          ) : null}
          <button type="submit" disabled={busy || code.length !== 6} className="btn-primary w-full text-[14px]">
            {busy ? "Подтверждение…" : "Подтвердить почту"}
          </button>
          <div className="text-center">
            <button
              type="button"
              onClick={resendCode}
              disabled={busy || resendCooldown}
              className="text-[12px] font-semibold text-moss underline underline-offset-2 transition-opacity disabled:opacity-50"
            >
              {busy ? "Отправка…" : "Отправить код заново"}
            </button>
            <p className="mt-1.5 text-[11px] text-muted">
              Письмо не пришло? Проверьте спам и папку «Нежелательная».
            </p>
          </div>
        </form>
        <Link href="/register" onClick={() => setPendingEmail(null)} className="block text-center text-[12px] font-semibold text-moss">
          ← Войти заново
        </Link>
      </div>
    );
  }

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
        <div className="mb-3">
          <label htmlFor="auth-password" className="mb-1.5 block text-[11px] font-semibold text-muted">
            Пароль {mode === "register" ? "(мин. 8 символов)" : ""}
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "••••••••" : "Ваш пароль"}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              minLength={mode === "register" ? 8 : undefined}
              required
              className="field py-3 pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-[#efece0]"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </div>
        {mode === "register" ? (
          <div className="mb-4">
            <label htmlFor="auth-confirm-password" className="mb-1.5 block text-[11px] font-semibold text-muted">
              Повторите пароль
            </label>
            <div className="relative">
              <input
                id="auth-confirm-password"
                type={showConfirm ? "text" : "password"}
                name="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={8}
                required
                className="field py-3 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((value) => !value)}
                aria-label={showConfirm ? "Скрыть пароль" : "Показать пароль"}
                aria-pressed={showConfirm}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-[#efece0]"
              >
                {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>
        ) : null}
        {message ? (
          <p role="alert" className="mb-3 rounded-xl border border-[#f0c8b5] bg-[#fbe9e0] px-3 py-2.5 text-[12.5px] font-medium text-clay">
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={busy} className="btn-primary w-full text-[14px]">
          {busy ? "Подождите…" : mode === "register" ? "Создать аккаунт" : "Войти"}
        </button>
        {mode === "login" ? (
          <p className="mt-2 text-center text-[12px]">
            <Link href="/forgot-password" className="font-semibold text-moss">
              Забыли пароль?
            </Link>
          </p>
        ) : null}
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
