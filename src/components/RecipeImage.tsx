"use client";

import { useState } from "react";
import { photoForRecipe } from "@/lib/photos";
import type { RecipeFull } from "@/lib/nutrition";

export default function RecipeImage({
  recipe,
  className = "",
  priority = false,
  alt,
}: {
  recipe: Pick<RecipeFull, "category" | "kind" | "items" | "slug" | "title" | "emoji">;
  className?: string;
  sizes?: string; // kept for call-site compatibility; actual sizing comes from the parent wrapper
  priority?: boolean;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = failed ? "/images/dishes/generic.jpg" : photoForRecipe(recipe);
  return (
    <div className={`${className} isolate overflow-hidden bg-[#e7e4d8]`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt ?? `${recipe.title} — фотография блюда`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
