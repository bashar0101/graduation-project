export const APP_NAME = "NutriPlan";

export const MACROS = [
  { key: "calories", label: "Calories", unit: "kcal", color: "var(--color-kcal)", bg: "bg-leaf-50 text-leaf-800" },
  { key: "protein", label: "Protein", unit: "g", color: "var(--color-protein)", bg: "bg-orange-50 text-orange-800" },
  { key: "carbs", label: "Carbs", unit: "g", color: "var(--color-carbs)", bg: "bg-amber-50 text-amber-800" },
  { key: "fat", label: "Fat", unit: "g", color: "var(--color-fat)", bg: "bg-blue-50 text-blue-800" },
];

export const SLOTS = [
  { key: "breakfast", label: "Breakfast", emoji: "🥣", from: 4 },
  { key: "lunch", label: "Lunch", emoji: "🥗", from: 11 },
  { key: "dinner", label: "Dinner", emoji: "🍲", from: 16 },
  { key: "snack", label: "Snack", emoji: "🍎", from: 21 },
];

/** The meal that makes sense right now (breakfast in the morning, and so on). */
export function slotForNow(date = new Date()) {
  const h = date.getHours();
  if (h < 4) return "snack";
  return [...SLOTS].reverse().find((s) => h >= s.from)?.key || "breakfast";
}

export const ACTIVITY = [
  { value: "sedentary", label: "Sedentary", hint: "Desk job, little exercise" },
  { value: "light", label: "Light", hint: "Exercise 1–3 days a week" },
  { value: "moderate", label: "Moderate", hint: "Exercise 3–5 days a week" },
  { value: "active", label: "Active", hint: "Hard exercise 6–7 days" },
  { value: "very_active", label: "Very active", hint: "Physical job or twice a day" },
];

export const GOALS = [
  { value: "lose_weight", label: "Lose weight", hint: "About −0.5 kg per week", emoji: "📉" },
  { value: "maintain_weight", label: "Maintain", hint: "Keep my current weight", emoji: "⚖️" },
  { value: "gain_muscle", label: "Gain muscle", hint: "About +0.5 kg per week, high protein", emoji: "💪" },
];

export const DIETS = [
  { value: "halal", label: "Halal", hint: "No pork, no alcohol" },
  { value: "no_pork", label: "No pork" },
  { value: "no_alcohol", label: "No alcohol" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
];

export const fmt = (n, digits = 0) =>
  n == null || Number.isNaN(n) ? "–" : Number(n).toLocaleString(undefined, { maximumFractionDigits: digits });

export function minutesLabel(m) {
  if (!m) return null;
  if (m < 60) return `${Math.round(m)} min`;
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return r ? `${h} h ${r} min` : `${h} h`;
}
