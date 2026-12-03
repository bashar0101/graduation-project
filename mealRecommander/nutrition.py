"""Daily nutrition targets.

The training data the old ML models learned from (user_info.csv) was generated with exactly
these formulas (verified: maximum difference 0.05 g). A regression model can only approximate
the formula it was trained on, so we use the formula itself: it is exact, explainable and has
no model files to load.

  BMR   Mifflin-St Jeor:  10*kg + 6.25*cm - 5*age + (5 male | -161 female)
  TDEE  BMR * activity factor
  goal  lose -500 kcal, gain +500 kcal  (about 0.5 kg per week)
  protein  g/kg: lose 1.6, maintain 1.2, gain 2.0
  fat      0.9 g/kg
  carbs    remaining calories / 4
"""
from __future__ import annotations

from dataclasses import dataclass

ACTIVITY_FACTORS = {"sedentary": 1.2, "light": 1.375, "moderate": 1.55, "active": 1.725, "very_active": 1.9}
GOAL_CALORIES = {"lose_weight": -500, "maintain_weight": 0, "gain_muscle": 500}
PROTEIN_PER_KG = {"lose_weight": 1.6, "maintain_weight": 1.2, "gain_muscle": 2.0}
FAT_PER_KG = 0.9

# How a day is split across meals (fractions of the daily targets).
MEAL_SHARES = {"breakfast": 0.25, "lunch": 0.35, "dinner": 0.30, "snack": 0.10}


class ProfileError(ValueError):
    pass


@dataclass(frozen=True)
class Profile:
    age: float
    gender: str
    weight: float
    height: float
    activity_level: str
    goal: str

    @staticmethod
    def from_dict(data: dict) -> "Profile":
        try:
            p = Profile(
                age=float(data["age"]),
                gender=str(data["gender"]).lower(),
                weight=float(data["weight"]),
                height=float(data["height"]),
                activity_level=str(data.get("activity_level") or data.get("activityLevel")).lower(),
                goal=str(data["goal"]).lower().replace(" ", "_"),
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise ProfileError(f"invalid or missing profile field: {exc}") from exc
        if p.gender not in ("male", "female"):
            raise ProfileError("gender must be 'male' or 'female'")
        if p.activity_level not in ACTIVITY_FACTORS:
            raise ProfileError(f"activity_level must be one of {sorted(ACTIVITY_FACTORS)}")
        if p.goal not in GOAL_CALORIES:
            raise ProfileError(f"goal must be one of {sorted(GOAL_CALORIES)}")
        if not (10 <= p.age <= 100 and 30 <= p.weight <= 300 and 120 <= p.height <= 230):
            raise ProfileError("age 10-100, weight 30-300 kg and height 120-230 cm are supported")
        return p


def daily_needs(p: Profile) -> dict:
    bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (5 if p.gender == "male" else -161)
    tdee = bmr * ACTIVITY_FACTORS[p.activity_level]
    calories = max(tdee + GOAL_CALORIES[p.goal], 1200 if p.gender == "female" else 1500)
    protein = PROTEIN_PER_KG[p.goal] * p.weight
    fat = FAT_PER_KG * p.weight
    carbs = max((calories - protein * 4 - fat * 9) / 4, 50)
    bmi = p.weight / (p.height / 100) ** 2
    return {
        "calories": round(calories, 1),
        "protein": round(protein, 1),
        "fat": round(fat, 1),
        "carbs": round(carbs, 1),
        "bmr": round(bmr, 1),
        "tdee": round(tdee, 1),
        "bmi": round(bmi, 1),
    }


def meal_targets(needs: dict, slot: str, consumed: dict | None = None) -> dict:
    """Targets for one meal: its share of the day, but never more than what is left today."""
    share = MEAL_SHARES.get(slot)
    out = {}
    for key in ("calories", "protein", "fat", "carbs"):
        target = needs[key] * share if share else needs[key] * 0.3
        if consumed:
            remaining = needs[key] - float(consumed.get(key, 0) or 0)
            target = min(target, max(remaining, needs[key] * 0.05))
        out[key] = target
    return out
