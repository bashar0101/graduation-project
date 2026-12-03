from pathlib import Path

import pytest

ART = Path(__file__).resolve().parents[1] / "artifacts"
pytestmark = pytest.mark.skipif(not (ART / "cards.parquet").exists(), reason="run build_index.py first")

PROFILE = {"age": 28, "gender": "male", "weight": 78, "height": 180, "activity_level": "moderate",
           "goal": "gain_muscle"}


@pytest.fixture(scope="module")
def rec():
    from recommender import Recommender
    return Recommender(ART)


def _words(rec, recipe_id):
    """Every word a diet filter must respect: ingredients AND the recipe name."""
    from textutils import words
    d = rec.details(recipe_id)
    return set(words(" ".join(i["name"] for i in d["ingredients"]) + " " + d["name"]))


def test_recommend_respects_dislikes_and_diet(rec):
    res = rec.recommend({"profile": PROFILE, "slot": "dinner", "n": 20, "diet": ["halal"],
                         "disliked_ingredients": ["mushrooms", "chicken"]})
    assert len(res["items"]) == 20
    for item in res["items"]:
        found = _words(rec, item["id"])
        for banned in ("mushroom", "chicken", "pork", "bacon", "wine"):
            assert banned not in found, (item["name"], banned)


def test_vegetarian_excludes_meat_even_when_ingredient_list_is_incomplete(rec):
    for slot in ("breakfast", "lunch", "dinner", "snack"):
        res = rec.recommend({"profile": PROFILE, "slot": slot, "n": 30, "diet": ["vegetarian"]})
        for item in res["items"]:
            found = _words(rec, item["id"])
            for meat in ("pork", "chicken", "beef", "shrimp", "bacon", "fish", "turkey", "salmon"):
                assert meat not in found, (slot, item["name"], meat)


def test_liked_recipes_shift_recommendations(rec):
    base = rec.recommend({"profile": PROFILE, "slot": "dinner", "n": 10})
    curry_ids = [i["id"] for i in rec.search("curry", n=5, slot="dinner")["items"]]
    liked = rec.recommend({"profile": PROFILE, "slot": "dinner", "n": 10, "liked_ids": curry_ids})
    assert {i["id"] for i in liked["items"]} != {i["id"] for i in base["items"]}
    assert not set(curry_ids) & {i["id"] for i in liked["items"]}, "already liked recipes are excluded"
    assert any("Similar to" in r for i in liked["items"] for r in i["reasons"])


def test_nutrition_fit_follows_targets(rec):
    res = rec.recommend({"profile": PROFILE, "slot": "lunch", "n": 10})
    target = res["targets"]["calories"]
    avg = sum(i["calories"] for i in res["items"]) / len(res["items"])
    assert 0.6 * target < avg < 1.4 * target


def test_meal_plan_adds_up_to_the_day(rec):
    plan = rec.meal_plan({"profile": PROFILE, "seed": 1})
    assert [p["slot"] for p in plan["plan"]] == ["breakfast", "lunch", "dinner", "snack"]
    assert all(p["recipe"] for p in plan["plan"])
    assert 0.6 * plan["needs"]["calories"] < plan["totals"]["calories"] < 1.25 * plan["needs"]["calories"]


def test_details_and_similar(rec):
    first = rec.search("lasagna", n=1)["items"][0]
    d = rec.details(first["id"])
    assert d["ingredients"] and d["instructions"]
    assert rec.similar(first["id"], n=5)
