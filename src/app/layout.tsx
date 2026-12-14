import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import { TopBar } from "@/components/TopBar";

export const metadata: Metadata = {
  title: "Простая пища — чистое питание и рецепты",
  description:
    "Приложение здорового питания по принципам адвентистов седьмого дня и советам Духа пророчества: рецепты, расчёт БЖУ и клетчатки, дневник питания, план на неделю и магазины рядом.",
  applicationName: "Простая пища",
};

export const viewport: Viewport = {
  themeColor: "#234136",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-28 pt-4 sm:px-6">
          <TopBar />
          <main className="flex-1">{children}</main>
          <footer className="mt-10 hidden pb-2 text-center text-[11px] leading-relaxed text-muted sm:block">
            Простая пища · принципы здоровья и советы Духа пророчества
            <br />
            Цены проверяются в официальных каталогах магазинов
          </footer>
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
