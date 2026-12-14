import type { RecipeFull } from "./nutrition";

export const FOOD_PHOTOS = {
  hero: "/images/hero.jpg",
  plant: "/images/hero.jpg",
} as const;

/** Near-real food photography for every catalog dish. */

type PhotoRecipe = Pick<RecipeFull, "category" | "kind" | "items" | "slug" | "title" | "emoji">;

export function photoForRecipe(recipe: PhotoRecipe) {
  return `/images/dishes/${recipe.slug}.jpg`;
}

export const PHOTO_CREDITS = "Фотографии блюд подготовлены для приложения.";
