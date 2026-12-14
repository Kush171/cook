"use client";

import Link from "next/link";
import { Logo } from "@/components/ui";

export function TopBar() {
  return (
    <header className="relative mb-2">
      <div className="flex h-12 items-center justify-between gap-2">
        <Link
          href="/"
          aria-label="На главную"
          className="inline-flex min-w-0 shrink items-center transition-transform active:scale-95"
        >
          <Logo compact />
        </Link>

        {/* справа: сначала «Что есть», потом + и настройки — как было изначально */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/pantry"
            className="m-0 flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-moss shadow-sm transition-transform active:scale-95"
          >
            🧺 Что есть
          </Link>

          <Link
            href="/recipes/new"
            aria-label="Создать рецепт"
            className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-b from-[#2a4b3e] to-[#172f26] text-[#fbfaf2] shadow-[0_10px_18px_-10px_rgba(23,47,38,0.9)] transition-transform active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="block h-[18px] w-[18px]"
              aria-hidden
            >
              <rect x="10" y="4.5" width="4" height="15" rx="2" />
              <rect x="4.5" y="10" width="15" height="4" rx="2" />
            </svg>
          </Link>

          <Link
            href="/settings"
            aria-label="Настройки"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-[#4a5a4e] shadow-sm transition-transform active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="block h-[17px] w-[17px]"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
