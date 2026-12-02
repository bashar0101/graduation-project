import { useEffect, useState } from "react";
import { ACTIVITY, DIETS, GOALS } from "../lib/constants";
import { Field, OptionCard } from "./ui";
import TagInput from "./TagInput";
import { Recipes } from "../api/client";

export const EMPTY_PROFILE = {
  age: "",
  gender: "",
  weight: "",
  height: "",
  activityLevel: "moderate",
  goal: "maintain_weight",
  diets: [],
  dislikedIngredients: [],
  likedIngredients: [],
  maxMinutes: "",
};

export function toPayload(p) {
  return {
    ...p,
    age: Number(p.age),
    weight: Number(p.weight),
    height: Number(p.height),
    maxMinutes: p.maxMinutes ? Number(p.maxMinutes) : null,
  };
}

let ingredientCache = null;
function useIngredientSuggestions() {
  const [list, setList] = useState(ingredientCache || []);
  useEffect(() => {
    if (ingredientCache) return;
    Recipes.meta()
      .then((m) => {
        ingredientCache = m.ingredients || [];
        setList(ingredientCache);
      })
      .catch(() => {});
  }, []);
  return list;
}

export function BodySection({ value, set, errors = {} }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field label="Age" error={errors.age} htmlFor="age">
        <input id="age" className="input" type="number" min="10" max="100" required value={value.age}
          onChange={(e) => set({ age: e.target.value })} placeholder="e.g. 25" />
      </Field>
      <Field label="Gender" error={errors.gender}>
        <div className="grid grid-cols-2 gap-2">
          {["male", "female"].map((g) => (
            <button key={g} type="button" aria-pressed={value.gender === g} onClick={() => set({ gender: g })}
              className={`rounded-xl border py-2.5 text-sm font-medium capitalize transition ${
                value.gender === g ? "border-leaf-500 bg-leaf-50 text-leaf-800" : "border-oat bg-white hover:border-leaf-200"
              }`}>
              {g}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Weight (kg)" error={errors.weight} htmlFor="weight">
        <input id="weight" className="input" type="number" step="0.1" min="30" max="300" required value={value.weight}
          onChange={(e) => set({ weight: e.target.value })} placeholder="e.g. 72.5" />
      </Field>
      <Field label="Height (cm)" error={errors.height} htmlFor="height">
        <input id="height" className="input" type="number" step="0.5" min="120" max="230" required value={value.height}
          onChange={(e) => set({ height: e.target.value })} placeholder="e.g. 175" />
      </Field>
    </div>
  );
}

export function LifestyleSection({ value, set }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="label">Your goal</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {GOALS.map((g) => (
            <OptionCard key={g.value} selected={value.goal === g.value} onClick={() => set({ goal: g.value })}
              title={g.label} hint={g.hint} emoji={g.emoji} />
          ))}
        </div>
      </div>
      <div>
        <p className="label">How active are you?</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {ACTIVITY.map((a) => (
            <OptionCard key={a.value} selected={value.activityLevel === a.value}
              onClick={() => set({ activityLevel: a.value })} title={a.label} hint={a.hint} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PreferencesSection({ value, set }) {
  const suggestions = useIngredientSuggestions();
  const toggleDiet = (d) =>
    set({ diets: value.diets.includes(d) ? value.diets.filter((x) => x !== d) : [...value.diets, d] });
  return (
    <div className="space-y-5">
      <div>
        <p className="label">Diet</p>
        <div className="flex flex-wrap gap-2">
          {DIETS.map((d) => {
            const on = value.diets.includes(d.value);
            return (
              <button key={d.value} type="button" aria-pressed={on} onClick={() => toggleDiet(d.value)} title={d.hint}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  on ? "border-leaf-600 bg-leaf-700 text-white" : "border-oat bg-white hover:border-leaf-300"
                }`}>
                {d.label}
              </button>
            );
          })}
        </div>
      </div>
      <Field label="Ingredients you don't eat" hint="They will never appear in your recommendations.">
        <TagInput tone="red" value={value.dislikedIngredients} onChange={(v) => set({ dislikedIngredients: v })}
          suggestions={suggestions} placeholder="e.g. mushrooms, shrimp…" />
      </Field>
      <Field label="Ingredients you love" hint="Optional. Helps before you have liked any recipes.">
        <TagInput value={value.likedIngredients} onChange={(v) => set({ likedIngredients: v })}
          suggestions={suggestions} placeholder="e.g. chicken, avocado…" />
      </Field>
      <Field label="Max cooking time (minutes)" hint="Leave empty for no limit.">
        <input className="input max-w-40" type="number" min="5" max="600" value={value.maxMinutes ?? ""}
          onChange={(e) => set({ maxMinutes: e.target.value })} placeholder="No limit" />
      </Field>
    </div>
  );
}
