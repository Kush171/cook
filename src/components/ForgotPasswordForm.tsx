"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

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

type Step = "request" | "reset" | "success";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const sendCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось отправить письмо.");
      setStep("reset");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    if (password !== confirmPassword) {
      setMessage("Пароли не совпадают. Введите их одинаково.");
      return;
    }
    if (password.length < 8) {
      setMessage("Пароль должен быть не короче 8 символов.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), password, confirmPassword }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сбросить пароль.");
      setStep("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ошибка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  };

  // ── Экран «Готово» ─────────────────────────────────────────────────────
  if (step === "success") {
    return (
      <div className="card p-6 text-center space-y-4">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-moss/15 text-moss" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="font-display text-[22px] leading-tight text-ink">Пароль успешно сброшен</h2>
        <p className="text-[13px] leading-relaxed text-muted">
          Теперь войдите в аккаунт с новым паролем. Код уже использован — не пытайтесь его повторить.
        </p>
        <Link href="/login" className="btn-primary inline-flex px-6 py-3 text-[14px]">
          Войти в аккаунт
        </Link>
      </div>
    );
  }

  // ── Шаг 2: код + новый пароль ──────────────────────────────────────────
  if (step === "reset") {
    return (
      <div className="space-y-4">
        <div
          className="relative overflow-hidden rounded-3xl border border-line p-6 text-[#f6f2e6]"
          style={{ background: "linear-gradient(160deg, #234136 0%, #172f26 100%)" }}
        >
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#b9c4ae]">
            Восстановление пароля
          </p>
          <h1 className="mt-2 font-display text-[26px] leading-tight text-[#fbfaf2]">
            Введите код и новый пароль
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#d3dcc9]">
            На <span className="font-semibold">{email}</span> отправлен 6-значный код. Введите его и придумайте новый пароль.
          </p>
        </div>
        <form onSubmit={reset} className="card p-5 space-y-3">
          <label htmlFor="reset-code" className="mb-1.5 block text-[11px] font-semibold text-muted">
            Код из письма
          </label>
          <input
            id="reset-code"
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
          <label htmlFor="reset-new-password" className="block text-[11px] font-semibold text-muted">
            Новый пароль (мин. 8 символов)
          </label>
          <div className="relative">
            <input
              id="reset-new-password"
              type={showPassword ? "text" : "password"}
              name="newPassword"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              minLength={8}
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
          <label htmlFor="reset-confirm-password" className="block text-[11px] font-semibold text-muted">
            Повторите пароль
          </label>
          <div className="relative">
            <input
              id="reset-confirm-password"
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
          {message ? (
            <p role="alert" className="rounded-xl border border-[#f0c8b5] bg-[#fbe9e0] px-3 py-2.5 text-[12.5px] font-medium text-clay">
              {message}
            </p>
          ) : null}
          <button type="submit" disabled={busy || code.length !== 6 || password.length < 8} className="btn-primary w-full text-[14px]">
            {busy ? "Сброс…" : "Сбросить пароль"}
          </button>
        </form>
        <div className="flex justify-between text-[12px]">
          <button
            type="button"
            onClick={() => { setMessage(null); setCode(""); setPassword(""); setConfirmPassword(""); setStep("request"); }}
            className="font-semibold text-moss"
          >
            ← Изменить email
          </button>
          <button
            type="button"
            onClick={() => { void sendCode({ preventDefault() {} } as React.FormEvent); }}
            className="font-semibold text-moss"
            disabled={busy}
          >
            Отправить ещё один код
          </button>
        </div>
      </div>
    );
  }

  // ── Шаг 1: email ──────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-3xl border border-line p-6 text-[#f6f2e6]"
        style={{ background: "linear-gradient(160deg, #234136 0%, #172f26 100%)" }}
      >
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#b9c4ae]">
          Забыли пароль?
        </p>
        <h1 className="mt-2 font-display text-[26px] leading-tight text-[#fbfaf2]">
          Сбросить пароль
        </h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#d3dcc9]">
          Укажите email, зарегистрированный на вашем аккаунте. Мы отправим на него 6-значный код для сброса пароля.
        </p>
      </div>
      <form onSubmit={sendCode} className="card p-5 space-y-3">
        <label htmlFor="forgot-email" className="mb-1.5 block text-[11px] font-semibold text-muted">
          Email
        </label>
        <input
          id="forgot-email"
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
          className="field py-3"
        />
        {message ? (
          <p role="alert" className="rounded-xl border border-[#f0c8b5] bg-[#fbe9e0] px-3 py-2.5 text-[12.5px] font-medium text-clay">
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={busy || !email.trim()} className="btn-primary w-full text-[14px]">
          {busy ? "Отправка…" : "Отправить код"}
        </button>
      </form>
      <p className="text-center text-[12px] text-muted">
        Вспомнили пароль?{" "}
        <Link href="/login" className="font-semibold text-moss">Вернуться ко входу</Link>
      </p>
    </div>
  );
}
