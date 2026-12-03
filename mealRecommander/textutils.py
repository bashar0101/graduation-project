"""Small text helpers shared by the offline build step and the online recommender.

Both sides MUST normalise text the same way, otherwise a disliked ingredient typed by a user
("Tomatoes") would not match the indexed word ("tomato").
"""
from __future__ import annotations

import html
import math
import re

# Food.com stores lists as R vectors:  c("a", "b", NA)  or a single quoted string.
_R_TOKEN = re.compile(r'"((?:[^"\\]|\\.)*)"|\bNA\b')
_WORD = re.compile(r"[a-z]+")
_ISO_DURATION = re.compile(r"^PT(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?$")

# pandas wrote this repr into cells when `fillna(df[col].mode)` was used without calling mode().
BOUND_METHOD_JUNK = "<bound method"


def identity(x):
    """Used as a picklable sklearn analyzer for token lists that are already prepared."""
    return x


def is_junk(value) -> bool:
    return not isinstance(value, str) or value.startswith(BOUND_METHOD_JUNK) or value.strip() == ""


def parse_r_vector(value) -> list:
    """Parse an R-style vector string into a Python list. Missing items (NA) become None.
    The Kaggle parquet file already stores real arrays; those are passed through."""
    if not isinstance(value, str) and hasattr(value, "__iter__"):
        return [None if v is None or (isinstance(v, float) and math.isnan(v)) else str(v) for v in value]
    if is_junk(value):
        return []
    s = value.strip()
    if s in ("character(0)", "NA"):
        return []
    if s.startswith("c("):
        body = s[2:-1] if s.endswith(")") else s[2:]
        return [None if m.group(1) is None else m.group(1).replace('\\"', '"') for m in _R_TOKEN.finditer(body)]
    return [s.strip('"')]


def clean_text(value) -> str:
    if is_junk(value):
        return ""
    return html.unescape(value).strip()


def singular(word: str) -> str:
    """Very small, predictable stemmer: tomatoes -> tomato, berries -> berry, eggs -> egg."""
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 4 and word.endswith("oes"):
        return word[:-2]
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def words(text: str) -> list[str]:
    return [singular(w) for w in _WORD.findall((text or "").lower())]


def set_of_words(text: str) -> set[str]:
    return set(words(text))


def ingredient_key(ingredient: str) -> str:
    """Canonical form of a whole ingredient phrase, used as one token for taste similarity."""
    return " ".join(words(ingredient))


def iso_minutes(value) -> float:
    """'PT1H30M' -> 90.0. Returns NaN when unknown."""
    if is_junk(value):
        return math.nan
    m = _ISO_DURATION.match(value.strip())
    if not m:
        return math.nan
    hours, minutes = m.group(1), m.group(2)
    return float(int(hours or 0) * 60 + int(minutes or 0))
