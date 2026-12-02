"""Meal recommendation API (Flask).

Only the Spring Boot backend talks to this service; the browser never calls it directly.

    .venv\\Scripts\\python app.py            # http://127.0.0.1:5000

Endpoints
  GET  /health
  GET  /meta                         categories + ingredient list for autocomplete
  POST /needs        {profile}       daily calories/macros + per-meal targets
  POST /recommend    {...}           ranked recipes for a meal slot (see Recommender.recommend)
  POST /meal-plan    {...}           one recipe per slot that adds up to the day's targets
  GET  /search?q=&n=&offset=&slot=&diet=&disliked=&max_minutes=
  POST /recipes/batch {ids}          recipe cards for a list of ids
  GET  /recipes/<id>                 full recipe (ingredients, steps, nutrition)
  GET  /recipes/<id>/similar?n=&diet=&disliked=
"""
from __future__ import annotations

import logging
import os
import time
from pathlib import Path

from flask import Flask, g, jsonify, request

from nutrition import MEAL_SHARES, Profile, ProfileError, daily_needs, meal_targets
from recommender import Recommender

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("meal-api")

ARTIFACTS = Path(os.environ.get("ARTIFACTS_DIR", Path(__file__).resolve().parent / "artifacts"))

app = Flask(__name__)
app.json.sort_keys = False

_t = time.time()
rec = Recommender(ARTIFACTS)
log.info("loaded %s recipes in %.1fs", f"{rec.n:,}", time.time() - _t)


def _csv_arg(name: str) -> list[str]:
    raw = request.args.get(name, "")
    return [x.strip() for x in raw.split(",") if x.strip()]


@app.before_request
def _start_timer():
    g.t0 = time.perf_counter()


@app.after_request
def _log_time(resp):
    log.info("%s %s -> %s in %.0f ms", request.method, request.path, resp.status_code,
             (time.perf_counter() - g.t0) * 1000)
    return resp


@app.errorhandler(ProfileError)
@app.errorhandler(ValueError)
def _bad_request(exc):
    return jsonify(error=str(exc)), 400


@app.get("/health")
def health():
    return jsonify(status="ok", recipes=rec.n, built_at=rec.meta.get("built_at"))


@app.get("/meta")
def meta():
    return jsonify(recipes=rec.n, categories=rec.meta["categories"],
                   ingredients=rec.meta["popular_ingredients"], diets=["halal", "no_pork", "no_alcohol",
                                                                       "vegetarian", "vegan"])


@app.post("/needs")
def needs():
    body = request.get_json(force=True) or {}
    profile = Profile.from_dict(body.get("profile", body))
    n = daily_needs(profile)
    return jsonify(needs=n, meals={slot: {k: round(v, 1) for k, v in meal_targets(n, slot).items()}
                                   for slot in MEAL_SHARES})


@app.post("/recommend")
def recommend():
    return jsonify(rec.recommend(request.get_json(force=True) or {}))


@app.post("/meal-plan")
def meal_plan():
    return jsonify(rec.meal_plan(request.get_json(force=True) or {}))


@app.get("/search")
def search():
    return jsonify(rec.search(
        request.args.get("q", ""),
        n=min(int(request.args.get("n", 24)), 60),
        offset=max(int(request.args.get("offset", 0)), 0),
        slot=request.args.get("slot") or "any",
        diet=_csv_arg("diet"),
        disliked_ingredients=_csv_arg("disliked"),
        max_minutes=request.args.get("max_minutes", type=float),
        categories=_csv_arg("category"),
    ))


@app.post("/recipes/batch")
def batch():
    body = request.get_json(force=True) or {}
    return jsonify(items=rec.cards_for(body.get("ids", [])[:200]))


@app.get("/recipes/<int:recipe_id>")
def recipe(recipe_id: int):
    d = rec.details(recipe_id)
    return (jsonify(d), 200) if d else (jsonify(error="recipe not found"), 404)


@app.get("/recipes/<int:recipe_id>/similar")
def similar(recipe_id: int):
    return jsonify(items=rec.similar(recipe_id, n=min(int(request.args.get("n", 8)), 30),
                                     diet=_csv_arg("diet"), disliked=_csv_arg("disliked")))


if __name__ == "__main__":
    host, port = os.environ.get("HOST", "127.0.0.1"), int(os.environ.get("PORT", 5000))
    try:
        from waitress import serve
        log.info("serving on http://%s:%s (waitress)", host, port)
        serve(app, host=host, port=port, threads=8)
    except ImportError:
        app.run(host=host, port=port)
