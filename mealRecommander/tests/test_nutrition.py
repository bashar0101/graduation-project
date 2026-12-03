from pathlib import Path

import pandas as pd
import pytest

from nutrition import Profile, ProfileError, daily_needs, meal_targets

USER_INFO = Path(__file__).resolve().parents[2] / "user_info.csv"


@pytest.mark.skipif(not USER_INFO.exists(), reason="user_info.csv not available")
def test_formula_reproduces_training_dataset():
    """The old ML models were trained on user_info.csv; the formula reproduces it exactly."""
    df = pd.read_csv(USER_INFO).dropna()
    worst = 0.0
    checked = 0
    for r in df.itertuples():
        p = Profile(r.age, r.gender, r.weight, r.height, r.activity_level, r.goal)
        n = daily_needs(p)
        if n["calories"] in (1200, 1500) or n["carbs"] == 50:  # safety floors; the dataset has none
            continue
        worst = max(worst, abs(n["calories"] - r.calories), abs(n["protein"] - r.protein_g),
                    abs(n["fat"] - r.fat_g), abs(n["carbs"] - r.carbs_g))
        checked += 1
    assert checked > 5000
    assert worst < 0.2


def test_meal_targets_never_exceed_what_is_left():
    n = daily_needs(Profile(30, "male", 80, 180, "moderate", "maintain_weight"))
    full = meal_targets(n, "dinner")
    assert full["calories"] == pytest.approx(n["calories"] * 0.30)
    late = meal_targets(n, "dinner", consumed={"calories": n["calories"] - 200})
    assert late["calories"] == pytest.approx(200)


def test_invalid_profile_is_rejected():
    with pytest.raises(ProfileError):
        Profile.from_dict({"age": 30, "gender": "x", "weight": 80, "height": 180,
                           "activity_level": "moderate", "goal": "lose_weight"})
