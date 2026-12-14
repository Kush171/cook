import type { ReactNode } from "react";
import Link from "next/link";

export function Card({
  children,
  className = "",
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  const Tag = as;
  return <Tag className={`card ${className}`}>{children}</Tag>;
}

export function SectionTitle({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[20px] leading-tight text-ink">{title}</h2>
        {hint ? <p className="mt-1 text-[12.5px] leading-snug text-muted">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

const TONES: Record<string, string> = {
  moss: "bg-moss-soft text-moss",
  clay: "bg-clay-soft text-clay",
  gold: "bg-gold-soft text-[#8a6820]",
  line: "bg-[#f1ede2] text-[#5f6b60]",
  danger: "bg-[#fbe3dd] text-[#a03d24]",
  dark: "bg-moss text-[#fdfbf4]",
};

export function Badge({
  children,
  tone = "line",
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof TONES | string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${TONES[tone] ?? TONES.line} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max,
  tone = "moss",
}: {
  value: number;
  max: number;
  tone?: "moss" | "clay" | "gold" | "ocean";
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const colors: Record<string, string> = {
    moss: "#2f4a3a",
    clay: "#bb5f39",
    gold: "#c29a3f",
    ocean: "#2b5566",
  };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#eee9dc]">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: colors[tone] }}
      />
    </div>
  );
}

export function MacroRow({
  label,
  value,
  target,
  unit = "г",
  tone = "moss",
}: {
  label: string;
  value: number;
  target?: number;
  unit?: string;
  tone?: "moss" | "clay" | "gold" | "ocean";
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
        <span className="font-medium text-[#3d4a41]">{label}</span>
        <span className="tabular text-muted">
          <span className="font-semibold text-ink">{Math.round(value)}</span>
          {target ? ` / ${Math.round(target)}` : ""} {unit}
        </span>
      </div>
      <ProgressBar value={value} max={target ?? Math.max(value, 1)} tone={tone} />
    </div>
  );
}

export function KosherNote({ text }: { text?: string }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-moss-soft/70 px-3.5 py-3 text-[12.5px] leading-snug text-[#3f5a48]">
      <span aria-hidden className="mt-[1px] text-[14px]">
        🌿
      </span>
      <span>
        {text ??
          "Библейский принцип питания (Лев. 11) и советы Духа пророчества: простой растительный стол, без свинины, крови и морских гадов без чешуи."}
      </span>
    </p>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/60 px-5 py-8 text-center">
      <p className="font-display text-[17px] text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted">{text}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition-colors hover:text-moss"
    >
      <span aria-hidden>←</span>
      {label}
    </Link>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-[13px] bg-gradient-to-br from-[#2f5647] via-[#234136] to-[#172f26] text-[16px] text-[#f6efdc] shadow-[0_8px_16px_-10px_rgba(23,47,38,0.9)]">
        ✦
      </span>
      {compact ? (
        <span className="font-display text-[15px] leading-none text-ink">Трапеза</span>
      ) : (
        <span className="leading-tight">
          <span className="block font-display text-[17px] text-ink">Трапеза</span>
          <span className="block text-[10px] uppercase tracking-[0.18em] text-muted">
            чистое питание
          </span>
        </span>
      )}
    </span>
  );
}
