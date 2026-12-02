import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock, Star, Users, Check } from "lucide-react";
import RecipeImage from "../components/RecipeImage";
import RecipeCard, { LikeButton } from "../components/RecipeCard";
import { ErrorNote, PageLoader, Spinner } from "../components/ui";
import { Meals, Profile, Recipes, errorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import { MACROS, SLOTS, fmt, minutesLabel, slotForNow } from "../lib/constants";

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [recipe, setRecipe] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [needs, setNeeds] = useState(null);
  const [error, setError] = useState("");
  const [slot, setSlot] = useState(slotForNow());
  const [servings, setServings] = useState(1);
  const [busy, setBusy] = useState(false);
  const [eaten, setEaten] = useState(false);

  useEffect(() => {
    setRecipe(null);
    setSimilar([]);
    setEaten(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    Recipes.get(id).then(setRecipe).catch((e) => setError(errorMessage(e, "Recipe not found")));
    Recipes.similar(id, 6).then(setSimilar).catch(() => {});
    Profile.needs().then((r) => setNeeds(r.needs)).catch(() => {});
  }, [id]);

  const eat = async () => {
    setBusy(true);
    try {
      await Meals.add(recipe.id, slot, servings);
      setEaten(true);
      notify(`Logged ${servings} serving${servings > 1 ? "s" : ""} for ${slot}`);
    } catch (e) {
      notify(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!recipe) return <PageLoader />;
  const n = recipe.nutrition;
  const card = { id: recipe.id, name: recipe.name };

  return (
    <article className="space-y-10">
      <button className="btn-ghost -ml-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="size-4" /> Back
      </button>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative self-start overflow-hidden rounded-3xl">
          <RecipeImage src={recipe.image} alt={recipe.name} className="h-72 w-full sm:h-96" />
          <LikeButton recipe={card} className="absolute right-4 top-4 size-11" />
        </div>

        <div className="flex flex-col">
          {recipe.category && <span className="chip w-fit bg-leaf-50 text-leaf-800">{recipe.category}</span>}
          <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">{recipe.name}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
            {recipe.minutes && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> {minutesLabel(recipe.minutes)}</span>}
            {recipe.servings && <span className="inline-flex items-center gap-1.5"><Users className="size-4" /> {fmt(recipe.servings)} servings</span>}
            {recipe.reviews > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="size-4 fill-crumb text-crumb" /> {fmt(recipe.rating, 1)} · {recipe.reviews} reviews
              </span>
            )}
          </div>
          {recipe.description && !recipe.description.startsWith("Make and share this") && (
            <p className="mt-4 text-muted">{recipe.description}</p>
          )}

          <div className="card mt-6 p-5">
            <p className="mb-3 text-sm font-semibold">Per serving</p>
            <div className="grid grid-cols-4 gap-2">
              {MACROS.map((m) => (
                <div key={m.key} className="rounded-xl bg-paper p-3 text-center">
                  <p className="font-display text-xl font-bold" style={{ color: m.color }}>{fmt(n[m.key])}</p>
                  <p className="text-[11px] text-muted">{m.key === "calories" ? "kcal" : `g ${m.label.toLowerCase()}`}</p>
                  {needs && <p className="mt-1 text-[11px] font-medium text-ink/70">{fmt((n[m.key] / needs[m.key]) * 100)}% of day</p>}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              Fiber {fmt(n.fiber, 1)} g · Sugar {fmt(n.sugar, 1)} g · Sat. fat {fmt(n.saturatedFat, 1)} g · Sodium {fmt(n.sodium)} mg
            </p>

            <div className="mt-5 flex flex-wrap items-end gap-2 border-t border-oat pt-5">
              <label className="text-xs text-muted">
                Meal
                <select className="input mt-1 w-auto py-2" value={slot} onChange={(e) => setSlot(e.target.value)}>
                  {SLOTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </label>
              <label className="text-xs text-muted">
                Servings
                <select className="input mt-1 w-auto py-2" value={servings} onChange={(e) => setServings(Number(e.target.value))}>
                  {[0.5, 1, 1.5, 2, 3].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <button className="btn-primary flex-1" onClick={eat} disabled={busy || eaten}>
                {busy ? <Spinner className="size-4 text-white" /> : eaten && <Check className="size-4" />}
                {eaten ? "Logged for today" : "I ate this"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="card p-6">
          <h2 className="mb-4 text-xl font-semibold">Ingredients</h2>
          <ul className="space-y-2.5">
            {recipe.ingredients.map((i, k) => (
              <li key={k} className="flex gap-3 text-sm">
                <span className="w-14 shrink-0 text-right font-semibold text-leaf-700">{i.quantity || "–"}</span>
                <span className="capitalize">{i.name}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-xl font-semibold">Steps</h2>
          {recipe.instructions.length ? (
            <ol className="space-y-4">
              {recipe.instructions.map((s, k) => (
                <li key={k} className="flex gap-3.5 text-sm leading-relaxed">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-leaf-50 text-xs font-bold text-leaf-800">{k + 1}</span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">No instructions were published for this recipe.</p>
          )}
        </section>
      </div>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Similar recipes</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((r) => <RecipeCard key={r.id} recipe={r} compact />)}
          </div>
        </section>
      )}
      <p className="text-xs text-muted">
        Recipe data from Food.com. <Link to="/discover" className="underline">Find more recipes</Link>
      </p>
    </article>
  );
}
