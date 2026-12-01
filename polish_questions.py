"""Retired one-off script. Run `python3 rebuild_question_bank.py` instead."""

raise SystemExit(
    "This legacy script is retired; it rewrote curated questions with regexes. "
    "Run `python3 rebuild_question_bank.py` to rebuild the bank."
)

import json
import re

questions_file = "/Users/bhaviksakarkar/Documents/Antigravity/trade-pulse-quiz/src/data/questions.json"

with open(questions_file) as f:
    questions = json.load(f)

for q in questions:
    sit = q["situation"]
    stock = q["stock_name"]
    year = q["year"]
    period = q.get("period", "").strip()

    # Determine scenario text
    sit_clean = re.sub(r"^In (?:the )?[^:]+this happened to [^:]+:\s*", "", sit)
    sit_clean = re.sub(r"^(This has played out before in the [^\.]+\.\s*|Same seasonal panic as now\.\s*)", "", sit_clean)
    sit_clean = re.sub(r"\s*(Do you [^?]+\?)\s*$", "", sit_clean)
    sit_clean = re.sub(r"^[A-Za-z\s]+,\s*\d{4}:\s*", "", sit_clean)
    sit_clean = re.sub(rf"^In {year}\s+", "", sit_clean)
    sit_clean = sit_clean.strip()

    # Build clear introductory sentence
    if period:
        if any(w in period.lower() for w in ["panic", "crash", "bear", "crisis", "fall", "lockdown"]):
            intro = f"During the {period} of {year}, this happened to {stock}:"
        else:
            intro = f"In the {year} {period} season, this happened to {stock}:"
    else:
        intro = f"In {year}, this happened to {stock}:"

    # Avoid duplicate stock names
    if sit_clean.lower().startswith(stock.lower()):
        q["situation"] = f"{intro} {sit_clean}"
    else:
        q["situation"] = f"{intro} {stock} {sit_clean}"

    # Determine dilemma
    # If the situation is about a rally, peak, high, gain, surge, mania, record:
    event_lower = (period + " " + sit_clean).lower()
    if any(k in event_lower for k in ["mania", "peak", "record", "ran", "gained", "surged", "rose", "doubled", "tripled", "all-time", "boom", "high", "bubble"]):
        q["question"] = "What's your move: do you invest now, or wait for it to come down?"
    elif any(k in event_lower for k in ["panic", "fell", "dropped", "drop", "crash", "halved", "lost", "slump", "freefall"]):
        q["question"] = "What's your move: do you buy the dip, or wait for the bottom?"
    else:
        q["question"] = "What's your move: do you invest now, or wait for it to come down?"

with open(questions_file, "w") as f:
    json.dump(questions, f, indent=2)

print("Perfected all questions!")
