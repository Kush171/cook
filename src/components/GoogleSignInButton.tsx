"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

declare global {
  interface Window {
    google?: any;
  }
}

export default function GoogleSignInButton({ redirect = "/settings" }: { redirect?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "unconfigured">(
    CLIENT_ID ? "loading" : "unconfigured",
  );
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    const handleCredential = async (credential?: string) => {
      if (!credential) {
        setError("Google не вернул токен. Попробуйте ещё раз.");
        return;
      }
      setStatus("loading");
      try {
        const response = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential }),
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Не удалось войти через Google.");
        router.push(redirect);
        router.refresh();
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Не удалось войти через Google.");
      }
    };

    const load = () =>
      new Promise<void>((resolve, reject) => {
        if (window.google?.accounts?.id) {
          resolve();
          return;
        }
        const existing = document.querySelector<HTMLScriptElement>("script[data-gsi]");
        if (existing) {
          existing.addEventListener("load", () => resolve(), { once: true });
          existing.addEventListener("error", () => reject(new Error("Google script failed")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.setAttribute("data-gsi", "1");
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Google script failed to load"));
        document.head.appendChild(script);
      });

    load()
      .then(() => {
        if (cancelled) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response: { credential?: string }) => {
            void handleCredential(response?.credential);
          },
          auto_select: false,
        });
        const container = containerRef.current;
        if (container) {
          window.google.accounts.id.renderButton(container, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "signin_with",
            shape: "pill",
            logo_alignment: "left",
            width: 320,
          });
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setError("Не удалось загрузить Google-окружение. Проверьте подключение к интернету.");
        }
      });

    return () => {
      cancelled = true;
    };
    // Все зависимости stable (router, redirect — значения текущего маршрута),
    // но useEffect построчно публикует только _один раз_ при монтировании.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-[#faf7ee] px-4 py-3">
        <p className="text-[11.5px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">Google-вход не настроен.</span> Укажите{" "}
          <code className="rounded bg-[#efece0] px-1 py-0.5 text-[10.5px]">GOOGLE_CLIENT_ID</code> и{" "}
          <code className="rounded bg-[#efece0] px-1 py-0.5 text-[10.5px]">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> в среде и перезапустите сервер (см. .env.example).
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div ref={containerRef} className="flex w-full justify-center" aria-busy={status === "loading"} />
      {status === "error" && error ? (
        <p className="mt-2 text-center text-[11.5px] font-medium text-clay">{error}</p>
      ) : null}
    </div>
  );
}
