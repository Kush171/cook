"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/",
    label: "Главное",
    icon: (
      <path d="M4.5 10.5 12 4l7.5 6.5V19a1 1 0 0 1-1 1h-3.5v-5.5h-5V20H5.5a1 1 0 0 1-1-1v-8.5Z" />
    ),
  },
  {
    href: "/recipes",
    label: "Рецепты",
    icon: (
      <>
        <path d="M5.5 4.5h10a2.5 2.5 0 0 1 2.5 2.5v13.5H7.5a2 2 0 0 1-2-2V5.5a1 1 0 0 1 1-1Z" />
        <path d="M9 9h6M9 12.5h6M9 16h3.5" />
      </>
    ),
  },
  {
    href: "/diary",
    label: "Дневник",
    icon: (
      <>
        <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15Z" />
        <path d="M9 8h6M9 12h4" />
      </>
    ),
  },
  {
    href: "/shops",
    label: "Магазины",
    icon: (
      <>
        <path d="M5 8h14l-1.1 11.2a1 1 0 0 1-1 .8H7.1a1 1 0 0 1-1-.8L5 8Z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </>
    ),
  },
  {
    href: "/profile",
    label: "Профиль",
    icon: (
      <>
        <circle cx="12" cy="8" r="3.4" />
        <path d="M5.5 20c.8-3.6 3.4-5.6 6.5-5.6s5.7 2 6.5 5.6" />
      </>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2" aria-label="Основная навигация">
      <div className="mx-auto flex max-w-md items-center justify-between gap-1 rounded-[26px] border border-line/80 bg-surface/95 px-1.5 py-1.5 shadow-[0_20px_45px_-20px_rgba(29,42,34,0.5)] backdrop-blur">
        {TABS.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 rounded-[20px] px-1 py-2 transition-colors ${
                active ? "bg-moss text-[#fdfbf4]" : "text-[#7a857c] hover:text-moss"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[20px] w-[20px]"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                {tab.icon}
              </svg>
              <span className="text-[9px] font-semibold tracking-tight">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
