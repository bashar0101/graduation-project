import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import RecipeCard, { CardSkeleton } from "../components/RecipeCard";
import { EmptyState, ErrorNote } from "../components/ui";
import { Likes, errorMessage } from "../api/client";
import { useLikes } from "../context/LikesContext";

export default function Favorites() {
  const { version } = useLikes();
  const [items, setItems] = useState(null);
  const [stats, setStats] = useState([]);
  const [filter, setFilter] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([Likes.list(), Likes.stats()])
      .then(([list, s]) => {
        // Liked list stores a snapshot; map it to the card shape used everywhere.
        setItems(list.map((l) => ({ ...l, id: l.recipeId })));
        setStats(s);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [version]);

  const shown = items?.filter((i) => !filter || i.category === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Favourites</h1>
        <p className="mt-1 text-muted">Every recipe you save teaches your recommendations what you like.</p>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {stats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFilter(null)}
            className={`chip px-3 py-1.5 text-sm ${!filter ? "bg-leaf-700 text-white" : "bg-white text-ink shadow-sm"}`}>
            All ({items?.length ?? 0})
          </button>
          {stats.map((s) => (
            <button key={s.category} onClick={() => setFilter(s.category)}
              className={`chip px-3 py-1.5 text-sm ${filter === s.category ? "bg-leaf-700 text-white" : "bg-white text-ink shadow-sm"}`}>
              {s.category} ({s.count})
            </button>
          ))}
        </div>
      )}
      {!items && !error ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
      ) : items?.length === 0 ? (
        <EmptyState icon={Heart} title="No favourites yet" action={<Link to="/discover" className="btn-primary">Discover recipes</Link>}>
          Tap the heart on any recipe you like. After a few, your plan and ideas will follow your taste.
        </EmptyState>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown?.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      )}
    </div>
  );
}
