import { Link } from "react-router-dom";
import { Clock, Heart, Star, Sparkles, Check } from "lucide-react";
import RecipeImage from "./RecipeImage";
import { fmt, minutesLabel } from "../lib/constants";
import { useLikes } from "../context/LikesContext";

export function MacroPills({ r, className = "" }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      <span className="chip bg-leaf-50 text-leaf-800">{fmt(r.calories)} kcal</span>
      <span className="chip bg-orange-50 text-orange-800">P {fmt(r.protein)}g</span>
      <span className="chip bg-amber-50 text-amber-800">C {fmt(r.carbs)}g</span>
      <span className="chip bg-blue-50 text-blue-800">F {fmt(r.fat)}g</span>
    </div>
  );
}

export function LikeButton({ recipe, className = "" }) {
  const { ids, toggle } = useLikes();
  const liked = ids.has(recipe.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(recipe);
      }}
      aria-pressed={liked}
      aria-label={liked ? "Remove from favourites" : "Save to favourites"}
      className={`grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105 ${className}`}
    >
      <Heart className={`size-4.5 ${liked ? "fill-red-500 text-red-500" : "text-ink"}`} />
    </button>
  );
}

export default function RecipeCard({ recipe, onEat, eaten, compact = false }) {
  const time = minutesLabel(recipe.minutes);
  return (
    <Link
      to={`/recipes/${recipe.id}`}
      className="card group animate-fade-up flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative">
        <RecipeImage src={recipe.image} alt={recipe.name} className={`w-full ${compact ? "h-36" : "h-44"}`} />
        <LikeButton recipe={recipe} className="absolute right-2.5 top-2.5" />
        {recipe.category && (
          <span className="chip absolute bottom-2.5 left-2.5 bg-white/90 text-ink backdrop-blur">{recipe.category}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="line-clamp-2 font-display text-[17px] font-semibold leading-snug group-hover:text-leaf-800">
          {recipe.name}
        </h3>
        <div className="flex items-center gap-3 text-xs text-muted">
          {time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {time}
            </span>
          )}
          {recipe.rating != null && recipe.reviews > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-crumb text-crumb" /> {fmt(recipe.rating, 1)} ({recipe.reviews})
            </span>
          )}
        </div>
        <MacroPills r={recipe} />
        {!compact && recipe.reasons?.length > 0 && (
          <ul className="space-y-1 border-t border-oat pt-2.5 text-xs text-muted">
            {recipe.reasons.slice(0, 2).map((reason) => (
              <li key={reason} className="flex gap-1.5">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-leaf-500" />
                <span className="line-clamp-1">{reason}</span>
              </li>
            ))}
          </ul>
        )}
        {onEat && (
          <button
            type="button"
            disabled={eaten}
            onClick={(e) => {
              e.preventDefault();
              onEat(recipe);
            }}
            className={`mt-auto ${eaten ? "btn-soft" : "btn-primary"} w-full`}
          >
            {eaten ? (
              <>
                <Check className="size-4" /> Eaten
              </>
            ) : (
              "I ate this"
            )}
          </button>
        )}
      </div>
    </Link>
  );
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="h-44 animate-pulse bg-oat" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-oat" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-oat" />
        <div className="h-6 w-full animate-pulse rounded bg-oat" />
      </div>
    </div>
  );
}
