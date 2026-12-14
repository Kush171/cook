import Link from "next/link";
import { Badge, Card, KosherNote, SectionTitle } from "@/components/ui";
import { WHITE_PRINCIPLES } from "@/lib/white";
import EightRemedies from "@/components/EightRemedies";
import { QUOTES, quoteOfTheme } from "@/lib/quotes";

export const dynamic = "force-static";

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

export default function PrinciplesPage() {
  return (
    <div className="space-y-5">
      <div>
        <Badge tone="moss">Дух пророчества</Badge>
        <h1 className="mt-2 font-display text-[27px] leading-tight text-ink">Принципы здоровья</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          Что Эллен Уайт учила в книгах о питании — «Законы здоровья», «Служение исцеления»,
          «Христианское воздержание и библейская гигиена» — и научная оценка того, что её можно
          применить в приложении. Цитаты даются дословно по первичным источникам; компиляции
          («Основы здорового питания» и др.) служат лишь справочным источником.
        </p>
      </div>

      {WHITE_PRINCIPLES.map((principle) => (
        <article key={principle.id} className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-[19px] leading-tight text-ink">{principle.title}</h2>
            <Badge tone={levelTone[principle.scienceLevel]} className="shrink-0">
              {levelLabel[principle.scienceLevel]}
            </Badge>
          </div>
          <p className="mt-1.5 text-[12.5px] leading-snug text-[#3d4a41]">{principle.short}</p>

          {(() => {
            const quote = QUOTES.find((item) => item.id === principle.quoteId);
            return (
              <div className="mt-3 rounded-2xl border border-line bg-[#fffdf6] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
                  Дух пророчества — дословно
                </p>
                {quote ? (
                  <blockquote className="mt-1.5 font-display text-[13px] leading-snug text-ink">
                    «{quote.text}»
                  </blockquote>
                ) : null}
                {quote ? (
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    <a
                      href={quote.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-dotted"
                    >
                      {quote.sourceLabel}
                    </a>
                  </p>
                ) : null}
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6820]">
                  Суть учения — пересказ
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#3d4a41]">{principle.paraphrase}</p>
              </div>
            );
          })()}

          <div className="mt-3 rounded-2xl bg-[#eef3ec] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3f5a48]">
              Научная оценка
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#3f5a48]">{principle.science}</p>
            <p className="mt-1.5 text-[10px] text-[#5a6e5e]">{principle.scienceSource}</p>
          </div>

          <div className="mt-3 rounded-2xl bg-moss-soft/50 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-moss">
              Как это делает приложение
            </p>
            <p className="mt-1 text-[12px] leading-snug text-[#3f5a48]">{principle.application}</p>
          </div>
        </article>
      ))}

      <section>
        <div className="rounded-2xl border border-line bg-[#fbf8f0] p-4">
          <h2 className="font-display text-[16px] text-ink">Все ли цитаты проверены?</h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#3d4a41]">
            Все цитаты на этой странице — дословные тексты, найденные и проверенные по открытым
            источникам — книгам Е. Уайт, письмам и рукописям, которые она оставила. ОЗП и
            «Воздержание» в источнике — компиляции, где она перепечатанны; цитаты приложены к
            первоисточнику, а не к компиляции. В связанном Google Drive нет оригинальных
            изданий — поэтому цитаты сопровождаются ссылкой на источник и главой. Если у вас
            есть оригинальные книги, сверьте цитаты напрямую с ними.
          </p>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Восемь природных средств"
          hint="Новый старт — основа здорового образа жизни"
        />
        <p className="mb-3 text-[12.5px] leading-snug text-muted">
          Нажмите на любую карточку, чтобы открыть подробности: дословную цитату, пересказ учения,
          научную оценку и то, как это делает приложение.
        </p>
        <EightRemedies />
      </section>

      <Card className="p-4">
        <h2 className="font-display text-[17px] text-ink">Плавный переход к растительному столу</h2>
        <ul className="mt-2 space-y-1.5">
          {[
            "Не переходите к растительному столу резко: заменяйте мясо постепенно, чтобы пища оставалась питательной и вкусной.",
            "Следите за белком: бобовые, орехи, цельные злаки и молочные продукты в умеренном количестве.",
            "Добавляйте блюда из чечевицы, нута и фасоли — они дают сытость и хорошо сочетаются с овощами.",
            "Если есть заболевание или беременность, согласуйте изменения с врачом.",
          ].map((item) => (
            <li key={item} className="flex gap-2 text-[12px] leading-snug text-[#3d4a41]">
              <span aria-hidden className="text-moss">
                •
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/recipes?category=second" className="btn-primary py-2.5 text-[13px]">
            Вторые блюда без мяса
          </Link>
          <Link href="/recipes" className="btn-ghost py-2.5 text-[13px]">
            Все рецепты
          </Link>
        </div>
      </Card>

      <KosherNote text="Приложение — кулинарный помощник, а не медицинская рекомендация. Цитаты на этой странице дословны и найдены по otkrovenie.de; оригинальные издания книг не включены в проект и не проверены. Научные оценки — на основе руководств ВОЗ и обзоров литературы; где научное подтверждение оспаривается, приложение говорит об этом прямо." />
    </div>
  );
}
