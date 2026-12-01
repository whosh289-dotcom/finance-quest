"""Curate the price-history question bank before the client loads it.

The raw generator created thousands of windows for every asset, but many of
them marked a personal preference as the answer: "Stay on sidelines" after a
flat year, "Sell to cut losses" after a fall, or "Wait for the bottom" after a
rise. This script keeps only windows where the follow-through is large enough
to make the answer objective, relabels the clear cases to the two actions named
in the question, and borrows the strongest distractors from the hand-written
bank.

Usage:
    python3 curate_generated_questions.py
    python3 rebuild_question_bank.py
    python3 seed_d1.py
"""

import json
import re
import shutil
from collections import Counter, defaultdict
from pathlib import Path

from rebuild_question_bank import (
    DIP_QUESTION,
    OUTCOMES,
    PEAK_QUESTION,
    TIERS,
)

ROOT = Path(__file__).resolve().parent
RAW_DIR = ROOT / "public" / "quiz-data"
CURATED_DIR = ROOT / "public" / "quiz-data-curated"
BUNDLE_NAME = "all-generated-questions.json"

MIN_SETUP_MOVE = 15
MIN_RESULT_MOVE = 15
PER_GROUP_CAP = 8

SETUP_RE = re.compile(r"\b(?:fell|ran up)\s+(\d+(?:\.\d+)?)%")
RESULT_RE = re.compile(r"(?<![\d.])([+-]\d+(?:\.\d+)?)%")

CANONICAL = {
    DIP_QUESTION: {"up": "Buy the dip", "down": "Wait for the bottom"},
    PEAK_QUESTION: {"up": "Invest now", "down": "Wait for it to come down"},
}

# A clear follow-through sometimes arrived with a personal-choice label. Those
# labels are safe to replace because the note already states what happened.
SOURCE_LABELS = {
    DIP_QUESTION: {"Buy the dip", "Wait for the bottom", "Sell to cut losses"},
    PEAK_QUESTION: {"Invest now", "Wait for it to come down"},
}

OUTCOME_FOR_ANSWER = {
    "Buy the dip": "v_rebound",
    "Wait for the bottom": "kept_falling",
    "Invest now": "continued_rally",
    "Wait for it to come down": "peaked_fell",
}


def wrong_answers(canonical: str, tier: str) -> list[str]:
    """Take three objective distractors from the curated bank for this answer."""
    outcome = OUTCOMES[OUTCOME_FOR_ANSWER[canonical]]
    order = (tier, *TIERS)
    chosen: list[str] = []
    for candidate_tier in order:
        for raw in outcome["wrongs"][candidate_tier]:
            text = raw.split(" — ", 1)[0].strip()
            if text != canonical and text not in chosen:
                chosen.append(text)
        if len(chosen) >= 3:
            break
    if len(chosen) < 3:
        raise ValueError(f"Not enough distractors for {canonical!r}")
    return chosen[:3]


def build_options(canonical: str, tier: str, question_id: str) -> list[dict]:
    options = [{"text": canonical, "correct": True}]
    options.extend({"text": text, "correct": False} for text in wrong_answers(canonical, tier))
    rotate = sum(ord(char) for char in question_id) % 4
    return options[rotate:] + options[:rotate]


def setup_key(situation: str) -> str:
    """One key per price window so overlapping windows cannot crowd a round."""
    return situation.split(". This is")[0].split(". The move")[0].strip()


def score(setup_move: float, result_move: float, note: str) -> float:
    # A decisive follow-through matters most. A strong setup and a full-year
    # window make the lesson easier to trust; both are only small tie-breakers.
    horizon_bonus = 2 if "twelve months" in note else 0
    return abs(result_move) + 0.15 * min(setup_move, 200) + horizon_bonus


def curate_question(question: dict) -> tuple[dict, str, float] | None:
    dilemma = question.get("question")
    if dilemma not in CANONICAL:
        return None

    setup_match = SETUP_RE.search(question.get("situation", ""))
    result_match = RESULT_RE.search(question.get("note", ""))
    if not setup_match or not result_match:
        return None

    setup_move = float(setup_match.group(1))
    result_move = float(result_match.group(1))
    if setup_move < MIN_SETUP_MOVE or abs(result_move) < MIN_RESULT_MOVE:
        return None

    source_answer = next(
        (option["text"] for option in question.get("options", []) if option.get("correct")),
        None,
    )
    if source_answer not in SOURCE_LABELS[dilemma]:
        return None

    direction = "up" if result_move > 0 else "down"
    canonical = CANONICAL[dilemma][direction]
    tier = question.get("difficulty", "easy")

    curated = dict(question)
    curated["options"] = build_options(canonical, tier, question["id"])
    return curated, canonical, score(setup_move, result_move, question["note"])


def main() -> None:
    if CURATED_DIR.exists():
        shutil.rmtree(CURATED_DIR)
    CURATED_DIR.mkdir(parents=True)

    groups: dict[tuple[str, str, str], list[tuple[float, dict, str]]] = defaultdict(list)
    rejected = Counter()

    for path in sorted(RAW_DIR.glob("*.json")):
        if path.name == BUNDLE_NAME:
            continue
        payload = json.loads(path.read_text(encoding="utf-8"))
        for question in payload.get("questions", []):
            result = curate_question(question)
            if result is None:
                rejected["ambiguous or subjective"] += 1
                continue
            curated, canonical, quality = result
            window = (curated["ticker"], setup_key(curated["situation"]))
            groups[(curated["ticker"], curated["difficulty"], canonical)].append(
                (quality, curated, window)
            )

    # Rank every candidate first, then take the best per answer group while
    # allowing each price window only once. A later, stronger window cannot be
    # crowded out simply because a weaker window was read first.
    ranked = []
    for group, candidates in groups.items():
        for quality, question, window in candidates:
            ranked.append((quality, question, window, group))
    ranked.sort(key=lambda entry: (-entry[0], entry[1]["id"]))

    kept: list[dict] = []
    used_per_group: Counter = Counter()
    seen_windows: set[tuple[str, str]] = set()
    for _, question, window, group in ranked:
        if used_per_group[group] >= PER_GROUP_CAP:
            continue
        if window in seen_windows:
            rejected["duplicate price window"] += 1
            continue
        seen_windows.add(window)
        kept.append(question)
        used_per_group[group] += 1

    by_ticker: dict[str, list[dict]] = defaultdict(list)
    for question in kept:
        by_ticker[question["ticker"]].append(question)

    for ticker, questions in by_ticker.items():
        key = re.sub(r"[^A-Za-z0-9]", "_", ticker).upper()
        output = CURATED_DIR / f"{key}.json"
        output.write_text(
            json.dumps(
                {"ticker": ticker, "curated": True, "questions": questions},
                indent=2,
                ensure_ascii=False,
            )
            + "\n",
            encoding="utf-8",
        )

    bundle = sorted(kept, key=lambda question: (question["ticker"], question["id"]))
    (CURATED_DIR / BUNDLE_NAME).write_text(
        json.dumps({"curated": True, "questions": bundle}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    answers = Counter(
        next(option["text"] for option in question["options"] if option["correct"])
        for question in kept
    )
    print(f"Curated {len(kept)} generated questions across {len(by_ticker)} assets")
    print(f"Answers: {dict(answers)}")
    print(f"Skipped: {dict(rejected)}")
    print(f"Wrote {CURATED_DIR} and {CURATED_DIR / BUNDLE_NAME}")


if __name__ == "__main__":
    main()
