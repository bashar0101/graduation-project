"""Offline build step.

Turns the raw Food.com CSV files into query-ready artifacts so the API can recommend from
ALL ~520k recipes in milliseconds instead of re-reading / re-training on every request.

Run once (takes a few minutes):

    .venv\\Scripts\\python build_index.py            # uses the CSVs in the parent folder
    .venv\\Scripts\\python build_index.py --data-dir D:\\data

Sources and what each one contributes
-------------------------------------
recipes_cleaned.csv   522k rows. Per-serving nutrition exactly as published by Food.com,
                      names, descriptions, images, categories, times, ingredients, instructions.
useful_data.csv       Same 522k recipes. Adds Keywords, ingredient quantities, rating,
                      review count and servings. (Its nutrition columns were divided by the
                      servings a second time, so they are NOT used.)
pre_procced_data*.csv, samped_data_recipe*.csv, selected_data_recipe_test.csv
                      Subsets / transformations of the same recipes (no new rows). They are
                      checked for coverage only.
user_info.csv         Used by tests to validate the daily-needs calculator.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import scipy.sparse as sp
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.preprocessing import normalize

from textutils import clean_text, identity, ingredient_key, is_junk, iso_minutes, parse_r_vector, set_of_words

HERE = Path(__file__).resolve().parent
DEFAULT_DATA_DIR = HERE.parent
ARTIFACTS = HERE / "artifacts"

# ---------------------------------------------------------------- category groups
NON_FOOD = {"Bath/Beauty", "Household Cleaner", "Homeopathy/Remedies"}
DRINK = {"Beverages", "Punch Beverage", "Shakes", "Smoothies", "Margarita"}
CONDIMENT = {
    "Sauces", "Salad Dressings", "Spreads", "Chutneys", "Jellies", "Stocks", "Canning",
    "Turkey Gravy", "Spaghetti Sauce", "Summer Dip",
}
DESSERT = {
    "Dessert", "Pie", "Bar Cookie", "Drop Cookies", "Candy", "Frozen Desserts", "Cheesecake",
    "Tarts", "Gelatin", "Ice Cream", "Peanut Butter Pie", "Lemon Cake", "Key Lime Pie",
    "Coconut Cream Pie", "Apple Pie", "Desserts Fruit", "Bread Pudding", "Snacks Sweet",
    "Chocolate Chip Cookies",
}
BREAD = {
    "Breads", "Quick Breads", "Yeast Breads", "Sourdough Breads", "Bread Machine", "Wheat Bread",
    "Buttermilk Biscuits",
}
BREAKFAST = {"Breakfast", "Breakfast Eggs", "Breakfast Casseroles", "Scones", "Oatmeal"}

# Per-serving sanity limits. Rows outside are data-entry errors (e.g. 40,000 kcal "per serving").
LIMITS = {
    "Calories": (1, 2500), "ProteinContent": (0, 250), "FatContent": (0, 250),
    "CarbohydrateContent": (0, 400), "SugarContent": (0, 400), "SodiumContent": (0, 10000),
}
NUTRITION = [
    "Calories", "ProteinContent", "FatContent", "CarbohydrateContent", "SugarContent",
    "FiberContent", "SaturatedFatContent", "SodiumContent", "CholesterolContent",
]


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def unimpute(series: pd.Series, valid_mask: pd.Series) -> pd.Series:
    """The old preprocessing filled missing numbers with the column mean (e.g. rating 4.632, 5.23
    reviews, 8.6 servings). Those values are impossible, so turn them back into NaN."""
    s = pd.to_numeric(series, errors="coerce")
    return s.where(valid_mask(s))


RAW_COLUMNS = [
    "RecipeId", "Name", "CookTime", "PrepTime", "TotalTime", "Description", "Images", "RecipeCategory",
    "Keywords", "RecipeIngredientQuantities", "RecipeIngredientParts", "AggregatedRating", "ReviewCount",
    "Calories", "FatContent", "SaturatedFatContent", "CholesterolContent", "SodiumContent",
    "CarbohydrateContent", "FiberContent", "SugarContent", "ProteinContent", "RecipeServings",
    "RecipeInstructions",
]


def load_sources(data_dir: Path) -> pd.DataFrame:
    """Prefer the original Kaggle file; otherwise use the project's two cleaned CSVs."""
    for name in ("recipes.parquet", "recipes.csv"):
        path = data_dir / name
        if path.exists():
            log(f"reading original Kaggle file {name}")
            df = pd.read_parquet(path) if name.endswith(".parquet") else pd.read_csv(path)
            log(f"  {len(df):,} rows")
            return df[[c for c in RAW_COLUMNS if c in df.columns]]

    if not ((data_dir / "recipes_cleaned.csv").exists() and (data_dir / "useful_data.csv").exists()):
        raise SystemExit(
            f"No recipe data in {data_dir}.\n"
            "Put ONE of these there:\n"
            "  - recipes.csv or recipes.parquet from https://www.kaggle.com/datasets/irkaal/foodcom-recipes-and-reviews\n"
            "  - recipes_cleaned.csv + useful_data.csv (the project's own copies)")

    log("reading recipes_cleaned.csv (nutrition, text, instructions)")
    base = pd.read_csv(data_dir / "recipes_cleaned.csv")
    log(f"  {len(base):,} rows")

    log("reading useful_data.csv (keywords, quantities, ratings, servings)")
    extra = pd.read_csv(
        data_dir / "useful_data.csv",
        usecols=["RecipeId", "Keywords", "RecipeIngredientQuantities", "AggregatedRating",
                 "ReviewCount", "RecipeServings"],
    )
    extra["AggregatedRating"] = unimpute(extra["AggregatedRating"], lambda s: (s * 2) % 1 == 0)
    extra["ReviewCount"] = unimpute(extra["ReviewCount"], lambda s: s % 1 == 0)
    extra["RecipeServings"] = unimpute(extra["RecipeServings"], lambda s: (s % 1 == 0) & (s <= 100))
    df = base.merge(extra, on="RecipeId", how="left")

    # Coverage check of the derived files: they must not contain recipes we would miss.
    ids = set(df["RecipeId"])
    for name in ["pre_procced_data.csv", "pre_procced_data_small.csv", "samped_data_recipe.csv",
                 "samped_data_recipe_cleaned.csv", "selected_data_recipe_test.csv"]:
        path = data_dir / name
        if path.exists():
            sub = pd.read_csv(path, usecols=["RecipeId"])["RecipeId"]
            log(f"  {name}: {len(sub):,} rows, {sub.isin(ids).mean():.1%} already in the full set")
    return df


def clean(df: pd.DataFrame) -> pd.DataFrame:
    log("cleaning")
    n0 = len(df)
    df["Name"] = df["Name"].map(clean_text)
    df["Description"] = df["Description"].map(clean_text)
    df["RecipeCategory"] = df["RecipeCategory"].map(lambda v: "" if is_junk(v) else v.strip()).astype(str)

    df["ingredients"] = df["RecipeIngredientParts"].map(
        lambda v: [clean_text(x) for x in parse_r_vector(v) if x])
    quantities = df["RecipeIngredientQuantities"].map(parse_r_vector)
    # Align quantities with ingredients (pad with None / cut extra) so index i matches.
    df["quantities"] = [(q + [None] * len(i))[: len(i)] for q, i in zip(quantities, df["ingredients"])]
    df["keywords"] = df["Keywords"].map(lambda v: [x for x in parse_r_vector(v) if x])
    df["instructions"] = df["RecipeInstructions"].map(lambda v: [clean_text(x) for x in parse_r_vector(v) if x])
    df["images"] = df["Images"].map(lambda v: [x for x in parse_r_vector(v) if x and x.startswith("http")])
    # The raw text columns are parsed now; free them (they are most of the memory).
    df.drop(columns=["RecipeIngredientParts", "RecipeIngredientQuantities", "Keywords", "RecipeInstructions",
                     "Images"], inplace=True)

    for col in NUTRITION:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    ok = df["Name"].ne("") & df["ingredients"].map(len).gt(0) & ~df["RecipeCategory"].isin(NON_FOOD)
    for col, (lo, hi) in LIMITS.items():
        ok &= df[col].between(lo, hi)
    df = df.loc[ok]
    log(f"  removed {n0 - len(df):,} rows (non-food, no ingredients, impossible nutrition)")

    df["sig"] = df["Name"].str.lower() + "|" + df["ingredients"].map(lambda l: ",".join(sorted(l)).lower())
    df = df.sort_values("ReviewCount", ascending=False, na_position="last").drop_duplicates("sig")
    log(f"  {len(df):,} recipes after removing duplicates")
    return df.sort_values("RecipeId").reset_index(drop=True)


def derive(df: pd.DataFrame) -> pd.DataFrame:
    log("deriving times, ratings and meal slots")
    total = df["TotalTime"].map(iso_minutes)
    fallback = df["PrepTime"].map(iso_minutes).fillna(0) + df["CookTime"].map(iso_minutes).fillna(0)
    df["total_minutes"] = total.fillna(fallback.where(fallback > 0))

    # Bayesian average: a 5.0 from 1 review must not beat a 4.8 from 300 reviews.
    reviews = df["ReviewCount"].fillna(0)
    rating = df["AggregatedRating"]
    global_mean = float(rating.mean())
    m = 5.0
    df["reviews"] = reviews.astype(int)
    df["rating"] = rating
    df["quality"] = (reviews * rating.fillna(global_mean) + m * global_mean) / (reviews + m)

    cat = df["RecipeCategory"]
    kw = df["keywords"].map(set)
    has_kw = lambda *names: kw.map(lambda s: any(n in s for n in names))  # noqa: E731
    is_drink = cat.isin(DRINK)
    is_condiment = cat.isin(CONDIMENT)
    is_dessert = cat.isin(DESSERT) | has_kw("Dessert", "Cookie & Brownie")
    is_bread = cat.isin(BREAD)
    # "Brunch" is too loose (it tags pasta and casseroles), so only the explicit Breakfast signals count.
    is_breakfast = cat.isin(BREAKFAST) | (has_kw("Breakfast") & ~is_dessert)
    cal, protein = df["Calories"], df["ProteinContent"]

    df["slot_breakfast"] = is_breakfast & ~is_condiment & cal.between(120, 1200)
    df["slot_main"] = ~(is_drink | is_condiment | is_dessert | is_bread) & cal.between(200, 1500) & (protein >= 8)
    df["slot_snack"] = ~(is_condiment | is_drink) & cal.between(60, 450)
    df["is_dessert"] = is_dessert
    df["is_drink"] = is_drink
    df["image"] = df["images"].map(lambda l: l[0] if l else "")
    return df


def build_matrices(df: pd.DataFrame):
    log("building taste matrix (TF-IDF of ingredients + keywords + category)")
    ing_tokens = df["ingredients"].map(lambda l: list({ingredient_key(x) for x in l if ingredient_key(x)}))
    ing_vec = TfidfVectorizer(analyzer=identity, min_df=3, sublinear_tf=True)
    X_ing = ing_vec.fit_transform(ing_tokens)

    kw_vec = TfidfVectorizer(analyzer=identity, min_df=5)
    X_kw = kw_vec.fit_transform(df["keywords"].map(lambda l: [k.lower() for k in l]))
    cat_vec = TfidfVectorizer(analyzer=identity, min_df=1)
    X_cat = cat_vec.fit_transform(df["RecipeCategory"].map(lambda c: [c.lower()] if c else []))

    # Ingredients drive taste the most; keywords (cuisine, style) and category refine it.
    taste = sp.hstack([normalize(X_ing), 0.6 * normalize(X_kw), 0.4 * normalize(X_cat)]).tocsr()
    taste = normalize(taste).astype(np.float32)

    log("building filter word index (for dislikes / diet filters)")
    # Food.com often drops the main ingredient from the parsed list ("Pulled Pork" lists only onions,
    # ginger ale and BBQ sauce), so the name, category and keywords are indexed too. A vegetarian
    # filter must never show pork because one field was incomplete.
    filter_text = (df["ingredients"].map(" ".join) + " " + df["Name"] + " " + df["RecipeCategory"] + " "
                   + df["keywords"].map(" ".join))
    word_vec = CountVectorizer(analyzer=set_of_words, binary=True, min_df=1)
    W = word_vec.fit_transform(filter_text).tocsc().astype(np.uint8)

    counts = pd.Series([t for toks in ing_tokens for t in toks]).value_counts()
    popular_ingredients = [i for i, c in counts.items() if c >= 50][:3000]
    return taste, ing_vec, W, word_vec, popular_ingredients


def write_details(df: pd.DataFrame, path: Path) -> None:
    log("writing recipe details to SQLite")
    if path.exists():
        path.unlink()
    con = sqlite3.connect(path)
    con.execute("CREATE TABLE recipe (id INTEGER PRIMARY KEY, data TEXT NOT NULL)")
    cols = ["RecipeId", "Name", "Description", "RecipeCategory", "keywords", "ingredients", "quantities",
            "instructions", "images", "RecipeServings", "total_minutes", "rating", "reviews", *NUTRITION]
    # In chunks: converting all 500k recipes to dicts at once needed gigabytes of RAM.
    table = df[cols]
    for start in range(0, len(table), 20000):
        rows = []
        for rec in table.iloc[start:start + 20000].to_dict(orient="records"):
            rec = {k: (None if isinstance(v, float) and np.isnan(v) else v) for k, v in rec.items()}
            rows.append((int(rec["RecipeId"]), json.dumps(rec, ensure_ascii=False)))
        con.executemany("INSERT INTO recipe VALUES (?, ?)", rows)
    con.commit()
    con.close()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    ap.add_argument("--out", type=Path, default=ARTIFACTS, help="where to write the artifacts")
    ap.add_argument("--limit", type=int, default=0, help="only use the first N recipes (for quick tests)")
    args = ap.parse_args()
    t0 = time.time()
    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    df = load_sources(args.data_dir)
    if args.limit:
        df = df.head(args.limit)
    df = derive(clean(df))
    taste, ing_vec, W, word_vec, popular = build_matrices(df)

    cards = pd.DataFrame({
        "id": df["RecipeId"].astype(np.int64),
        "name": df["Name"],
        "category": df["RecipeCategory"],
        "image": df["image"],
        "calories": df["Calories"].astype(np.float32),
        "protein": df["ProteinContent"].astype(np.float32),
        "fat": df["FatContent"].astype(np.float32),
        "carbs": df["CarbohydrateContent"].astype(np.float32),
        "sugar": df["SugarContent"].astype(np.float32),
        "fiber": df["FiberContent"].fillna(0).astype(np.float32),
        "sodium": df["SodiumContent"].astype(np.float32),
        "minutes": df["total_minutes"].astype(np.float32),
        "rating": df["rating"].astype(np.float32),
        "reviews": df["reviews"].astype(np.int32),
        "quality": df["quality"].astype(np.float32),
        "slot_breakfast": df["slot_breakfast"],
        "slot_main": df["slot_main"],
        "slot_snack": df["slot_snack"],
        "is_dessert": df["is_dessert"],
        "is_drink": df["is_drink"],
    })
    cards.to_parquet(out / "cards.parquet", index=False)
    sp.save_npz(out / "taste.npz", taste)
    sp.save_npz(out / "ingredient_words.npz", W)
    joblib.dump({"ingredient_vectorizer": ing_vec, "word_vocabulary": word_vec.vocabulary_},
                out / "vectorizers.joblib")
    meta = {
        "recipes": int(len(cards)),
        "built_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "categories": cards["category"].value_counts().head(80).index.tolist(),
        "popular_ingredients": popular,
    }
    (out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    write_details(df, out / "details.sqlite")

    log(f"done: {len(cards):,} recipes, taste matrix {taste.shape} in {time.time() - t0:.0f}s")
    log(f"  breakfast {int(cards.slot_breakfast.sum()):,} | main {int(cards.slot_main.sum()):,} | "
        f"snack {int(cards.slot_snack.sum()):,} | with image {int((cards.image != '').sum()):,}")


if __name__ == "__main__":
    main()
