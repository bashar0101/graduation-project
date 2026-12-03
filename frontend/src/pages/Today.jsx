import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Shuffle, Trash2, UtensilsCrossed, Info } from "lucide-react";
import MacroRing from "../components/MacroRing";
import RecipeCard, { CardSkeleton } from "../components/RecipeCard";
import RecipeImage from "../components/RecipeImage";
import { EmptyState, ErrorNote, PageLoader, Segmented, Spinner } from "../components/ui";
import { Meals, Recipes, errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useLikes } from "../context/LikesContext";
import { MACROS, SLOTS, fmt, slotForNow } from "../lib/constants";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Today() {
  const { user } = useAuth();
  const notify = useToast();
  const { version: likesVersion } = useLikes();
  const [day, setDay] = useState(null);
  const [plan, setPlan] = useState(null);
  const [planSeed, setPlanSeed] = useState(1);
  const [slot, setSlot] = useState(slotForNow());
  const [recs, setRecs] = useState(null);
  const [recSeed, setRecSeed] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadDay = useCallback(() => Meals.day().then(setDay), []);

  useEffect(() => {
    loadDay().catch((e) => setError(errorMessage(e)));
  }, [loadDay]);

  useEffect(() => {
    setPlan(null);
    Recipes.mealPlan(planSeed).then(setPlan).catch((e) => setError(errorMessage(e)));
  }, [planSeed, likesVersion]);

  const loadRecs = useCallback(() => {
    setRecs(null);
    Recipes.recommend({ slot, n: 9, seed: recSeed ?? undefined })
      .then(setRecs)
      .catch((e) => setError(errorMessage(e)));
  }, [slot, recSeed]);

  useEffect(() => {
    loadRecs();
  }, [loadRecs, likesVersion]);

  const eat = async (recipe, mealSlot) => {
    setBusyId(recipe.id);
    try {
      await Meals.add(recipe.id, mealSlot);
      notify(`Added ${recipe.name} to ${mealSlot}`);
      await loadDay();
      loadRecs(); // remaining targets changed, so recommendations change too
    } catch (e) {
      notify(errorMessage(e), "error");
    } finally {
      setBusyId(null);
    }
  };

  const removeMeal = async (m) => {
    await Meals.remove(m.id);
    notify("Removed from today");
    await loadDay();
    loadRecs();
  };

  if (!day && !error) return <PageLoader label="Preparing your day…" />;
  const needs = day?.needs?.needs;
  const eatenIds = new Set(day?.meals.map((m) => m.recipeId));
  const eatenSlots = new Set(day?.meals.map((m) => m.slot));
  const slotLabel = SLOTS.find((s) => s.key === slot)?.label.toLowerCase();

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {greeting()}, {user?.firstName}
          </h1>
        </div>
        <Link to="/discover" className="btn-soft">Browse all recipes</Link>
      </section>

      <ErrorNote>{error}</ErrorNote>

      {needs && (
        <section className="card p-5 sm:p-7" aria-label="Today's progress">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Today’s progress</h2>
            <span className="inline-flex items-center gap-1 text-xs text-muted" title="Mifflin-St Jeor equation adjusted for your goal">
              <Info className="size-3.5" /> Target {fmt(needs.calories)} kcal
            </span>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {MACROS.map((m) => (
              <MacroRing key={m.key} label={m.label} unit={m.unit} color={m.color}
                value={day.consumed[m.key]} target={needs[m.key]} />
            ))}
          </div>
          {day.meals.length > 0 && (
            <ul className="mt-6 divide-y divide-oat border-t border-oat">
              {day.meals.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  <RecipeImage src={m.image} alt={m.name} className="size-11 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/recipes/${m.recipeId}`} className="line-clamp-1 text-sm font-medium hover:text-leaf-700">
                      {m.name}
                    </Link>
                    <p className="text-xs text-muted">
                      <span className="capitalize">{m.slot || "meal"}</span> · {fmt(m.calories)} kcal · P {fmt(m.protein)} g
                    </p>
                  </div>
                  <button className="btn-ghost px-2" onClick={() => removeMeal(m)} aria-label={`Remove ${m.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="plan-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="plan-title" className="text-2xl font-bold">Your plan for today</h2>
            <p className="text-sm text-muted">One dish per meal that together fit your daily targets.</p>
          </div>
          <button className="btn-soft" onClick={() => setPlanSeed((s) => s + 1)} disabled={!plan}>
            <Shuffle className="size-4" /> <span className="hidden sm:inline">New plan</span>
          </button>
        </div>
        {!plan ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{SLOTS.map((s) => <CardSkeleton key={s.key} />)}</div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {plan.plan.map(({ slot: s, recipe }) => {
                const meta = SLOTS.find((x) => x.key === s);
                return (
                  <div key={s} className="flex flex-col">
                    <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                      <span aria-hidden>{meta.emoji}</span> {meta.label}
                      {eatenSlots.has(s) && <span className="chip bg-leaf-50 text-leaf-800">done</span>}
                    </p>
                    {recipe ? (
                      <RecipeCard compact recipe={recipe} eaten={eatenIds.has(recipe.id) || busyId === recipe.id}
                        onEat={(r) => eat(r, s)} />
                    ) : (
                      <div className="card grid h-full place-items-center p-6 text-sm text-muted">No match. Try loosening your filters</div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-muted">
              Plan total: <b className="text-ink">{fmt(plan.totals.calories)} kcal</b> · P {fmt(plan.totals.protein)} g · C{" "}
              {fmt(plan.totals.carbs)} g · F {fmt(plan.totals.fat)} g
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="ideas-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ideas-title" className="text-2xl font-bold">More ideas for {slotLabel}</h2>
            <p className="text-sm text-muted">Ranked by your taste, what’s left of your targets today, and ratings.</p>
          </div>
          <div className="flex items-center gap-2">
            <Segmented value={slot} onChange={setSlot} options={SLOTS.map((s) => ({ value: s.key, label: s.label }))} />
            <button className="btn-ghost px-2.5" onClick={() => setRecSeed(Date.now() % 100000)} aria-label="Show other ideas" title="Show other ideas">
              {recs ? <RefreshCw className="size-4" /> : <Spinner className="size-4" />}
            </button>
          </div>
        </div>
        {!recs ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
        ) : recs.items.length === 0 ? (
          <EmptyState icon={UtensilsCrossed} title="Nothing matches right now">
            Your filters (diet, disliked ingredients, cooking time) exclude every {slotLabel} recipe. Loosen them in your profile.
          </EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recs.items.map((r) => (
              <RecipeCard key={r.id} recipe={r} eaten={eatenIds.has(r.id) || busyId === r.id} onEat={(x) => eat(x, slot)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
