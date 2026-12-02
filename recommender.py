"""Hybrid content-based recommender over the full Food.com recipe set.

score = w_taste * taste_similarity      (what the user likes: ingredients, cuisine, category)
      + w_fit   * nutrition_fit         (how close the recipe is to this meal's macro targets)
      + w_qual  * quality               (Bayesian average rating, so 1 review can't win)

followed by hard filters (dislikes, diet, time, meal slot) and MMR re-ranking for variety.
Everything heavy is precomputed by build_index.py, so a request is a few vector operations.
"""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import scipy.sparse as sp
from sklearn.preprocessing import normalize

from nutrition import MEAL_SHARES, Profile, daily_needs, meal_targets
from textutils import ingredient_key, words

# Words that exclude a recipe for a diet (matched as whole, singularised ingredient words).
DIET_WORDS: dict[str, list[str]] = {
    "no_pork": ["pork", "bacon", "ham", "prosciutto", "pancetta", "lard", "chorizo", "pepperoni",
                "salami", "gelatin"],
    "no_alcohol": ["wine", "beer", "rum", "vodka", "brandy", "whiskey", "whisky", "bourbon", "liqueur",
                   "sherry", "tequila", "gin", "cognac", "champagne", "kahlua", "amaretto", "schnapp",
                   "vermouth", "sake", "ale", "lager", "marsala"],
    "vegetarian": ["beef", "chicken", "pork", "bacon", "ham", "turkey", "lamb", "veal", "sausage", "fish",
                   "salmon", "tuna", "shrimp", "prawn", "crab", "lobster", "anchovy", "gelatin", "prosciutto",
                   "pepperoni", "salami", "duck", "goose", "venison", "mutton", "steak", "meat", "clam",
                   "mussel", "oyster", "scallop", "squid", "octopu", "tilapia", "cod", "halibut", "chorizo",
                   "pancetta", "lard", "hamburger", "brisket", "rib", "sirloin", "chuck", "trout", "catfish"],
}
DIET_WORDS["vegan"] = DIET_WORDS["vegetarian"] + [
    "milk", "butter", "cheese", "egg", "cream", "yogurt", "honey", "whey", "ghee", "mayonnaise",
    "buttermilk", "parmesan", "mozzarella", "cheddar", "ricotta",
]
DIET_WORDS["halal"] = sorted(set(DIET_WORDS["no_pork"] + DIET_WORDS["no_alcohol"]))

SLOTS = ("breakfast", "lunch", "dinner", "snack", "any")
CARD_FIELDS = ["id", "name", "category", "image", "calories", "protein", "fat", "carbs", "sugar", "fiber",
               "minutes", "rating", "reviews"]


def _clean(v):
    if isinstance(v, (np.floating, float)):
        return None if np.isnan(v) else round(float(v), 1)
    if isinstance(v, np.integer):
        return int(v)
    if isinstance(v, np.bool_):
        return bool(v)
    return v


class Recommender:
    def __init__(self, artifacts: Path):
        artifacts = Path(artifacts)
        if not (artifacts / "cards.parquet").exists():
            raise FileNotFoundError(f"No artifacts in {artifacts}. Run `python build_index.py` first.")
        cards = pd.read_parquet(artifacts / "cards.parquet")
        self.cards = cards
        self.n = len(cards)
        self.ids = cards["id"].to_numpy()
        self.cal = cards["calories"].to_numpy(np.float32)
        self.protein = cards["protein"].to_numpy(np.float32)
        self.fat = cards["fat"].to_numpy(np.float32)
        self.carbs = cards["carbs"].to_numpy(np.float32)
        self.minutes = cards["minutes"].to_numpy(np.float32)
        self.rating = cards["rating"].to_numpy(np.float32)
        self.reviews = cards["reviews"].to_numpy(np.int32)
        q = cards["quality"].to_numpy(np.float32)
        self.quality = np.clip((q - 3.5) / 1.5, 0, 1) * 0.8 + 0.2 * np.log1p(self.reviews) / np.log1p(self.reviews.max())
        self.has_image = (cards["image"] != "").to_numpy()
        self.names_lower = cards["name"].str.lower()
        self.slot_mask = {
            "breakfast": cards["slot_breakfast"].to_numpy(),
            "lunch": cards["slot_main"].to_numpy(),
            "dinner": cards["slot_main"].to_numpy(),
            "snack": cards["slot_snack"].to_numpy(),
            "any": np.ones(self.n, dtype=bool),
        }
        self.taste = sp.load_npz(artifacts / "taste.npz").tocsr()
        self.words = sp.load_npz(artifacts / "ingredient_words.npz").tocsc()
        vec = joblib.load(artifacts / "vectorizers.joblib")
        self.ing_vocab: dict = vec["ingredient_vectorizer"].vocabulary_
        self.ing_idf = vec["ingredient_vectorizer"].idf_
        self.word_vocab: dict = vec["word_vocabulary"]
        self.meta = json.loads((artifacts / "meta.json").read_text(encoding="utf-8"))
        self.details_db = artifacts / "details.sqlite"
        self._diet_cache: dict[str, np.ndarray] = {}

    # ------------------------------------------------------------------ helpers
    def rows_of(self, ids) -> np.ndarray:
        ids = np.asarray([int(i) for i in ids or [] if str(i).lstrip("-").isdigit()], dtype=np.int64)
        if ids.size == 0:
            return np.empty(0, dtype=np.int64)
        pos = np.searchsorted(self.ids, ids)
        pos = np.clip(pos, 0, self.n - 1)
        return pos[self.ids[pos] == ids]

    def _rows_with_word(self, word: str) -> np.ndarray:
        col = self.word_vocab.get(word)
        if col is None:
            return np.empty(0, dtype=np.int32)
        return self.words.indices[self.words.indptr[col]:self.words.indptr[col + 1]]

    def contains_any(self, terms) -> np.ndarray:
        """Rows whose ingredients contain any of the terms. A multi-word term needs all its words."""
        hit = np.zeros(self.n, dtype=bool)
        for term in terms or []:
            ws = words(term)
            if not ws:
                continue
            rows = self._rows_with_word(ws[0])
            for w in ws[1:]:
                rows = np.intersect1d(rows, self._rows_with_word(w), assume_unique=True)
            hit[rows] = True
        return hit

    def diet_mask(self, diets) -> np.ndarray:
        ok = np.ones(self.n, dtype=bool)
        for d in diets or []:
            d = str(d).lower()
            if d not in DIET_WORDS:
                continue
            if d not in self._diet_cache:
                self._diet_cache[d] = ~self.contains_any(DIET_WORDS[d])
            ok &= self._diet_cache[d]
        return ok

    def card(self, row: int, **extra) -> dict:
        rec = self.cards.iloc[row]
        out = {f: _clean(rec[f]) for f in CARD_FIELDS}
        out.update(extra)
        return out

    # ------------------------------------------------------------------ scoring parts
    def taste_profile(self, liked_rows: np.ndarray, liked_ingredients) -> np.ndarray | None:
        """User taste vector = mean of liked recipes' vectors (+ explicitly liked ingredients)."""
        parts = []
        if liked_rows.size:
            parts.append(np.asarray(self.taste[liked_rows].mean(axis=0)).ravel())
        cols = [self.ing_vocab[k] for k in (ingredient_key(i) for i in liked_ingredients or []) if k in self.ing_vocab]
        if cols:
            v = np.zeros(self.taste.shape[1], dtype=np.float32)
            v[cols] = self.ing_idf[cols]
            parts.append(v / np.linalg.norm(v) * (0.5 if parts else 1.0))
        if not parts:
            return None
        v = np.sum(parts, axis=0)
        return (v / (np.linalg.norm(v) or 1.0)).astype(np.float32)

    def nutrition_fit(self, rows: np.ndarray, t: dict, goal: str | None) -> np.ndarray:
        def rel(x, target):
            return (x[rows] - target) / max(target, 1.0)

        e_cal, e_pro, e_fat, e_carb = rel(self.cal, t["calories"]), rel(self.protein, t["protein"]), \
            rel(self.fat, t["fat"]), rel(self.carbs, t["carbs"])
        if goal == "lose_weight":
            e_cal = np.where(e_cal > 0, e_cal * 1.5, e_cal)          # going over hurts more
        if goal == "gain_muscle":
            e_pro = np.where(e_pro < 0, e_pro * 1.5, e_pro * 0.3)    # too little protein hurts more
        else:
            e_pro = np.where(e_pro > 0, e_pro * 0.5, e_pro)          # extra protein is fine
        dist = 0.40 * np.abs(e_cal) + 0.30 * np.abs(e_pro) + 0.15 * np.abs(e_fat) + 0.15 * np.abs(e_carb)
        return np.exp(-2.0 * dist).astype(np.float32)

    # ------------------------------------------------------------------ public API
    def candidate_mask(self, req: dict, slot: str) -> np.ndarray:
        mask = self.slot_mask[slot].copy()
        mask &= self.diet_mask(req.get("diet"))
        if req.get("disliked_ingredients"):
            mask &= ~self.contains_any(req["disliked_ingredients"])
        if req.get("max_minutes"):
            mask &= np.nan_to_num(self.minutes, nan=1e9) <= float(req["max_minutes"])
        if req.get("categories"):
            mask &= self.cards["category"].isin(req["categories"]).to_numpy()
        if req.get("with_image"):
            mask &= self.has_image
        if req.get("query"):
            for w in str(req["query"]).lower().split():
                mask &= self.names_lower.str.contains(w, regex=False).to_numpy()
        exclude = self.rows_of(req.get("exclude_ids")) if req.get("exclude_ids") else []
        mask[exclude] = False
        return mask

    def recommend(self, req: dict) -> dict:
        slot = req.get("slot") or "any"
        if slot not in SLOTS:
            raise ValueError(f"slot must be one of {SLOTS}")
        n = max(1, min(int(req.get("n") or 12), 60))
        profile = Profile.from_dict(req["profile"]) if req.get("profile") else None
        needs = daily_needs(profile) if profile else None
        targets = meal_targets(needs, slot, req.get("consumed")) if needs else None

        liked_rows = self.rows_of(req.get("liked_ids"))
        req = {**req, "exclude_ids": list(req.get("exclude_ids") or []) + list(req.get("liked_ids") or [])}
        mask = self.candidate_mask(req, slot)
        cand = np.flatnonzero(mask)
        if cand.size == 0:
            return {"slot": slot, "targets": targets, "items": []}

        profile_vec = self.taste_profile(liked_rows, req.get("liked_ingredients"))
        taste = (self.taste @ profile_vec)[cand] if profile_vec is not None else np.zeros(cand.size, np.float32)
        if profile_vec is not None and taste.max() > 0:
            taste = taste / taste.max()
        fit = self.nutrition_fit(cand, targets, profile.goal) if targets else np.full(cand.size, 0.5, np.float32)
        quality = self.quality[cand]

        # Nutrition fit leads; taste personalises within the dishes that fit. Liked *recipes* are a
        # stronger signal than a few typed ingredients, so they get more weight.
        if profile_vec is not None and targets:
            w = (0.30, 0.55, 0.15) if liked_rows.size else (0.15, 0.65, 0.20)
        elif targets:
            w = (0.0, 0.75, 0.25)
        elif profile_vec is not None:
            w = (0.70, 0.0, 0.30)
        else:
            w = (0.0, 0.0, 1.0)
        score = w[0] * taste + w[1] * fit + w[2] * quality + 0.04 * self.has_image[cand]
        avoid = self.rows_of(req.get("avoid_similar_ids"))
        if avoid.size:  # e.g. the meal plan: don't serve four chicken dishes in one day
            sim_to_avoid = (self.taste[cand] @ self.taste[avoid].T).max(axis=1).toarray().ravel()
            score = score - 0.35 * sim_to_avoid
        if req.get("seed") is not None:  # small jitter so "refresh" shows new but still good ideas
            score = score + np.random.default_rng(int(req["seed"])).uniform(0, 0.03, cand.size)

        top = cand[np.argsort(-score)[: max(n * 15, 150)]]
        top_score = dict(zip(cand, score))
        picked = self._mmr(top, np.array([top_score[r] for r in top]), n, lam=0.75)

        items = []
        sims_to_likes = None
        if liked_rows.size and picked:
            sims_to_likes = (self.taste[picked] @ self.taste[liked_rows].T).toarray()
        idx = {r: i for i, r in enumerate(cand)}
        for k, r in enumerate(picked):
            i = idx[r]
            reasons = []
            if sims_to_likes is not None and sims_to_likes[k].max() > 0.25:
                src = liked_rows[int(sims_to_likes[k].argmax())]
                reasons.append(f"Similar to {self.cards.iloc[src]['name']}")
            if targets and fit[i] > 0.6:
                reasons.append(f"Fits your {slot} target ({self.cal[r]:.0f} of {targets['calories']:.0f} kcal)")
            if targets and self.protein[r] >= 0.9 * targets["protein"]:
                reasons.append(f"High protein ({self.protein[r]:.0f} g)")
            if self.reviews[r] >= 10 and (self.rating[r] or 0) >= 4.5:
                reasons.append(f"Rated {self.rating[r]:.1f} by {self.reviews[r]} people")
            if not np.isnan(self.minutes[r]) and self.minutes[r] <= 30:
                reasons.append(f"Ready in {self.minutes[r]:.0f} min")
            items.append(self.card(r, score=round(float(score[i]), 3), reasons=reasons[:3], scores={
                "taste": round(float(taste[i]), 3), "nutrition": round(float(fit[i]), 3),
                "quality": round(float(quality[i]), 3)}))
        return {"slot": slot, "targets": targets and {k: round(v, 1) for k, v in targets.items()},
                "needs": needs, "candidates": int(cand.size), "items": items}

    def _mmr(self, rows: np.ndarray, scores: np.ndarray, n: int, lam: float) -> list[int]:
        """Maximal Marginal Relevance: trade a bit of score for variety (no 10 near-identical pastas)."""
        if rows.size <= n:
            return rows.tolist()
        sims = (self.taste[rows] @ self.taste[rows].T).toarray()
        chosen = [0]
        best_sim = sims[0].copy()
        for _ in range(n - 1):
            mmr = lam * scores - (1 - lam) * best_sim
            mmr[chosen] = -np.inf
            j = int(np.argmax(mmr))
            chosen.append(j)
            best_sim = np.maximum(best_sim, sims[j])
        return rows[chosen].tolist()

    def meal_plan(self, req: dict) -> dict:
        """One recipe per slot; each pick reduces what is left for the next slots."""
        if not req.get("profile"):
            raise ValueError("profile is required for a meal plan")
        needs = daily_needs(Profile.from_dict(req["profile"]))
        consumed = {k: float((req.get("consumed") or {}).get(k, 0) or 0) for k in ("calories", "protein", "fat", "carbs")}
        exclude = list(req.get("exclude_ids") or [])
        plan = []
        for slot in req.get("slots") or ["breakfast", "lunch", "dinner", "snack"]:
            res = self.recommend({**req, "slot": slot, "n": 1, "consumed": consumed, "exclude_ids": exclude,
                                  "avoid_similar_ids": exclude[len(req.get("exclude_ids") or []):]})
            item = res["items"][0] if res["items"] else None
            plan.append({"slot": slot, "targets": res["targets"], "recipe": item})
            if item:
                exclude.append(item["id"])
                for k in consumed:
                    consumed[k] += item[k] or 0
        totals = {k: round(consumed[k] - float((req.get("consumed") or {}).get(k, 0) or 0), 1) for k in consumed}
        return {"needs": needs, "shares": MEAL_SHARES, "plan": plan, "totals": totals}

    def similar(self, recipe_id: int, n: int = 8, diet=None, disliked=None) -> list[dict]:
        rows = self.rows_of([recipe_id])
        if rows.size == 0:
            return []
        r = int(rows[0])
        sims = (self.taste @ self.taste[r].T).toarray().ravel()
        score = 0.85 * sims + 0.15 * self.quality
        ok = self.diet_mask(diet) & ~self.contains_any(disliked)
        ok[r] = False
        ok &= self.names_lower.to_numpy() != self.names_lower.iloc[r]
        score[~ok] = -1
        top = np.argpartition(-score, n)[:n]
        top = top[np.argsort(-score[top])]
        return [self.card(int(i), similarity=round(float(sims[i]), 3)) for i in top if score[i] > 0]

    def search(self, query: str, n: int = 24, offset: int = 0, **filters) -> dict:
        slot = filters.pop("slot", None) or "any"
        mask = self.candidate_mask({**filters, "query": query}, slot)
        rows = np.flatnonzero(mask)
        order = rows[np.argsort(-(self.quality[rows] + 0.04 * self.has_image[rows]))]
        page = order[offset: offset + n]
        return {"total": int(rows.size), "items": [self.card(int(r)) for r in page]}

    def cards_for(self, ids) -> list[dict]:
        return [self.card(int(r)) for r in self.rows_of(ids)]

    def details(self, recipe_id: int) -> dict | None:
        con = sqlite3.connect(f"file:{self.details_db.as_posix()}?mode=ro", uri=True)
        try:
            row = con.execute("SELECT data FROM recipe WHERE id = ?", (int(recipe_id),)).fetchone()
        finally:
            con.close()
        if not row:
            return None
        d = json.loads(row[0])
        return {
            "id": d["RecipeId"], "name": d["Name"], "description": d["Description"],
            "category": d["RecipeCategory"], "keywords": d["keywords"], "images": d["images"],
            "image": d["images"][0] if d["images"] else "",
            "ingredients": [{"name": i, "quantity": q} for i, q in zip(d["ingredients"], d["quantities"])],
            "instructions": d["instructions"], "servings": d["RecipeServings"], "minutes": d["total_minutes"],
            "rating": d["rating"], "reviews": d["reviews"],
            "nutrition": {
                "calories": d["Calories"], "protein": d["ProteinContent"], "fat": d["FatContent"],
                "carbs": d["CarbohydrateContent"], "sugar": d["SugarContent"], "fiber": d["FiberContent"],
                "saturatedFat": d["SaturatedFatContent"], "sodium": d["SodiumContent"],
                "cholesterol": d["CholesterolContent"],
            },
        }
