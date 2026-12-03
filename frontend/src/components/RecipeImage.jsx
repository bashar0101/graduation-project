import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

/** About two thirds of Food.com recipes have no photo, so a calm placeholder is part of the design. */
export default function RecipeImage({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-leaf-50 via-oat to-leaf-100 text-leaf-700/50 ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="size-8" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
