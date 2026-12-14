"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui";
import {
  EIGHT_REMEDIES,
  EIGHT_REMEDIES_CANONICAL,
  type Remedy,
} from "@/lib/white";

const levelLabel: Record<string, string> = {
  "подтверждено": "подтверждено наукой",
  "частично": "частично подтверждено",
  "нет прямых доказательств": "без прямых доказательств",
};

const levelTone: Record<string, "moss" | "gold" | "line"> = {
  "подтверждено": "moss",
  "частично": "gold",
  "нет прямых доказательств": "line",
};

function RemedyModal({
  remedy,
  index,
  onClose,
}: {
  remedy: Remedy;
  index: number;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#17231c]/45"
      role="dialog"
      aria-modal="true"
      aria-label={remedy.title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[480px] flex-col overflow-y-auto rounded-t-[28px] bg-surface shadow-2xl">
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" aria-hidden />
        <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
              {String(index + 1).padStart(2, "0")} · Восемь природных средств
            </p>
            <h2 className="mt-1 font-display text-[20px] leading-tight text-ink">
              {remedy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1ede2] text-[15px] text-muted transition-colors hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 px-4 pb-6">
          <Badge tone={levelTone[remedy.scienceLevel]}>{levelLabel[remedy.scienceLevel]}</Badge>

          <div className="rounded-2xl border border-line bg-[#fffdf6] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
              Дух пророчества — дословно
            </p>
            <blockquote className="mt-1.5 font-display text-[13px] leading-snug text-ink">
              «{remedy.quote.text}»
            </blockquote>
            <p className="mt-2 text-[10.5px] text-muted">
              <a
                href={remedy.quote.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline decoration-dotted"
              >
                {remedy.quote.sourceLabel}
              </a>
            </p>
          </div>

          <div className="rounded-2xl bg-[#eef3ec] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3f5a48]">
              Суть учения — пересказ
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#3f5a48]">{remedy.paraphrase}</p>
          </div>

          <div className="rounded-2xl bg-[#fbf8f0] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
              Научная оценка
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#5f6b60]">{remedy.science}</p>
            <p className="mt-1.5 text-[10px] text-muted">{remedy.scienceSource}</p>
          </div>

          <div className="rounded-2xl bg-moss-soft/50 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
              Как это делает приложение
            </p>
            <p className="mt-1 text-[12px] leading-snug text-[#3f5a48]">{remedy.application}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EightRemedies() {
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = EIGHT_REMEDIES.find((item) => item.id === openId) ?? null;
  const selectedIndex = selected
    ? EIGHT_REMEDIES.findIndex((item) => item.id === selected.id)
    : -1;

  return (
    <>
      <blockquote className="mb-3 rounded-2xl border border-[#e6decb] bg-[#fffdf6] px-3.5 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
          Из «Служение исцеления», гл. 8
        </p>
        <p className="mt-1.5 font-display text-[13px] leading-snug text-ink">
          «{EIGHT_REMEDIES_CANONICAL.text}»
        </p>
        <p className="mt-2 text-[10.5px] text-muted">
          <a
            href={EIGHT_REMEDIES_CANONICAL.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-dotted"
          >
            {EIGHT_REMEDIES_CANONICAL.sourceLabel}
          </a>
        </p>
      </blockquote>

      <div className="grid grid-cols-2 gap-2">
        {EIGHT_REMEDIES.map((remedy, index) => (
          <button
            key={remedy.id}
            type="button"
            onClick={() => setOpenId(remedy.id)}
            className="card-flat group p-3 text-left transition-transform hover:-translate-y-[1px] hover:shadow-sm"
            aria-label={`${remedy.title} — открыть подробности`}
          >
            <p className="text-[11px] font-semibold text-moss">
              {String(index + 1).padStart(2, "0")}
            </p>
            <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink">
              {remedy.title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted">
              {remedy.text}
            </p>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-moss">
              Подробнее
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </span>
          </button>
        ))}
      </div>

      {selected ? (
        <RemedyModal
          remedy={selected}
          index={selectedIndex}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </>
  );
}
