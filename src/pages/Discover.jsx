import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SearchX } from "lucide-react";
import RecipeCard, { CardSkeleton } from "../components/RecipeCard";
import { EmptyState, ErrorNote, Segmented, Spinner } from "../components/ui";
import { Recipes, errorMessage } from "../api/client";
import { SLOTS, fmt } from "../lib/constants";

const PAGE = 24;
const TIMES = [
  { value: "", label: "Any time" },
  { value: "15", label: "≤ 15 min" },
  { value: "30", label: "≤ 30 min" },
  { value: "60", label: "≤ 1 hour" },
];

export default function Discover() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const slot = params.get("slot") || "any";
  const maxMinutes = params.get("time") || "";
  const [text, setText] = useState(q);
  const [result, setResult] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const browsing = !q;

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v && v !== "any" ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // Debounced search while typing.
  useEffect(() => {
    const t = setTimeout(() => text !== q && update({ q: text.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => {
    setResult(null);
    setError("");
    const req = browsing
      ? Recipes.recommend({ slot, n: PAGE, maxMinutes: maxMinutes || undefined, withImage: true }).then((r) => ({
          total: r.items.length,
          items: r.items,
        }))
      : Recipes.search({ q, slot: slot === "any" ? undefined : slot, maxMinutes: maxMinutes || undefined, n: PAGE });
    req.then(setResult).catch((e) => setError(errorMessage(e)));
  }, [q, slot, maxMinutes, browsing]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const more = await Recipes.search({
        q, slot: slot === "any" ? undefined : slot, maxMinutes: maxMinutes || undefined, n: PAGE, offset: result.items.length,
      });
      setResult((r) => ({ ...r, items: [...r.items, ...more.items] }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Discover</h1>
        <p className="mt-1 text-muted">Search half a million recipes. Your diet and disliked ingredients are always respected.</p>
      </div>

      <div className="card flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search recipes</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
          <input className="input border-transparent bg-paper pl-10" placeholder="Search: lentil soup, salmon, pancakes…"
            value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={slot} onChange={(v) => update({ slot: v })}
            options={[{ value: "any", label: "All" }, ...SLOTS.map((s) => ({ value: s.key, label: s.label }))]} />
          <select className="input w-auto py-2" value={maxMinutes} onChange={(e) => update({ time: e.target.value })}
            aria-label="Cooking time">
            {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      <ErrorNote>{error}</ErrorNote>

      {result && (
        <p className="text-sm text-muted">
          {browsing ? "Top picks for you right now" : `${fmt(result.total)} recipes found for “${q}”`}
        </p>
      )}

      {!result && !error ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <CardSkeleton key={i} />)}</div>
      ) : result?.items.length === 0 ? (
        <EmptyState icon={SearchX} title="No recipes found">
          Try another word, or remove the time and meal filters.
        </EmptyState>
      ) : (
        result && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((r) => <RecipeCard key={r.id} recipe={r} />)}
            </div>
            {!browsing && result.items.length < result.total && (
              <div className="flex justify-center">
                <button className="btn-soft" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore && <Spinner className="size-4" />} Load more
                </button>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
