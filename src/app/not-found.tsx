import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-3xl bg-moss-soft text-[26px]">
        🍲
      </span>
      <h1 className="mt-3 font-display text-[24px] leading-tight text-ink">Блюдо не найдено</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        Возможно, рецепт был переименован или удалён. Вернитесь в каталог чистых рецептов или
        создайте свой.
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href="/recipes" className="btn-primary">
          В каталог
        </Link>
        <Link href="/recipes/new" className="btn-ghost">
          Создать рецепт
        </Link>
      </div>
    </div>
  );
}
