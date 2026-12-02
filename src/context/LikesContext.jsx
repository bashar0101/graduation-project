import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Likes, errorMessage } from "../api/client";
import { useToast } from "./ToastContext";

const LikesContext = createContext(null);

/** Set of liked recipe ids, shared by every heart button in the app. */
export function LikesProvider({ children }) {
  const [ids, setIds] = useState(() => new Set());
  const [version, setVersion] = useState(0); // bumps when likes change, so pages can refetch
  const notify = useToast();

  useEffect(() => {
    Likes.ids()
      .then((list) => setIds(new Set(list)))
      .catch(() => {});
  }, []);

  const toggle = useCallback(
    async (recipe) => {
      const id = recipe.id;
      const liked = ids.has(id);
      setIds((s) => {
        const n = new Set(s);
        liked ? n.delete(id) : n.add(id);
        return n;
      });
      try {
        if (liked) await Likes.remove(id);
        else await Likes.add(id);
        setVersion((v) => v + 1);
        notify(liked ? "Removed from favourites" : "Saved. Your recommendations will learn from it");
      } catch (e) {
        setIds((s) => {
          const n = new Set(s);
          liked ? n.add(id) : n.delete(id);
          return n;
        });
        notify(errorMessage(e), "error");
      }
    },
    [ids, notify]
  );

  return <LikesContext.Provider value={{ ids, toggle, version }}>{children}</LikesContext.Provider>;
}

export const useLikes = () => useContext(LikesContext);
