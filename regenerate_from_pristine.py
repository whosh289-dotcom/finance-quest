"""Retired one-off script. Run `python3 rebuild_question_bank.py` instead."""

raise SystemExit(
    "This legacy script is retired; it restores an old question bank. "
    "Run `python3 rebuild_question_bank.py` to rebuild the curated bank."
)

import json
import re

source_path = "/Users/bhaviksakarkar/.gemini/antigravity/brain/263c0586-1fd8-4656-8183-ac3f531475ce/scratch/all_questions.json"
dest_path = "/Users/bhaviksakarkar/Documents/Antigravity/trade-pulse-quiz/src/data/questions.json"

with open(source_path) as f:
    pristine = json.load(f)

def clean_pristine_situation(q):
    sit = q["situation"]
    stock = q["stock_name"]
    year = q["year"]
    period = q.get("period", "").strip()

    cleaned = re.sub(r"^(This has played out before in the [^\.]+\.\s*|Same seasonal panic as now\.\s*)", "", sit)
    cleaned = re.sub(r"\s*Do you [^?]+\?\s*$", "", cleaned)
    cleaned = re.sub(r"^[A-Za-z\s]+,\s*\d{4}:\s*", "", cleaned)
    cleaned = re.sub(rf"^In {year}\s+", "", cleaned)
    cleaned = cleaned.strip().rstrip('. ')

    if not cleaned.lower().startswith(stock.lower()):
        cleaned = f"{stock} {cleaned}"

    if period:
        return f"During the {period} of {year}, {cleaned}."
    else:
        return f"In {year}, {cleaned}."

def generate_trading_options(raw_options, is_dip):
    options_out = []
    
    for opt in raw_options:
        text = opt["text"].lower()
        correct = opt["correct"]
        
        if is_dip:
            if any(w in text for w in ["doubled", "tripled", "gained", "rose", "rebound", "recovered", "ended 2020 near", "up 8", "up 7", "up 5", "high", "back near"]):
                desc = "Buy the dip — The selloff is an emotional overreaction; expect a rapid multi-month recovery."
            elif any(w in text for w in ["flat", "stayed under", "stayed below", "stayed flat", "years to regain"]):
                desc = "Stay on sidelines — Structural damage is done; price will stagnate flat for years."
            elif any(w in text for w in ["halved", "800", "10,000", "fell to", "another 30%", "crash", "bankrupt", "kept falling"]):
                desc = "Wait for the bottom — Selling volume is just beginning; expect another punishing leg down."
            elif any(w in text for w in ["slightly below", "ended slightly"]):
                desc = "Hold cautious cash — Expect a mild dead-cat bounce that fails to clear pre-crash highs."
            else:
                desc = "Wait on cash — Downside momentum remains dominant; wait for a confirmed support base."
        else:
            if any(w in text for w in ["added", "gained", "surged", "171%", "34%", "rose", "100,000", "record", "doubled", "held above"]):
                desc = "Invest now — Structural momentum and secular demand are unstoppable; ride the rally higher."
            elif any(w in text for w in ["flat", "stayed", "sideways", "two years"]):
                desc = "Wait and see — Valuations are stretched to the limit; price will consolidate sideways for years."
            elif any(w in text for w in ["50%", "60%", "73%", "crashed", "fell", "slumped", "dropped back"]):
                desc = "Wait for it to come down — Euphoria has peaked; expect a sharp 50%+ mean-reversion crash."
            elif any(w in text for w in ["bankrupt", "zero"]):
                desc = "Short the bubble — Fundamentals do not justify the price; expect a catastrophic collapse."
            else:
                desc = "Park in cash — The risk-reward is heavily skewed negative; wait for a major pullback."
        
        options_out.append({
            "text": desc,
            "correct": correct
        })
    
    seen = set()
    fallback_alts = [
        "Scale in gradually — Build a partial position while holding reserve cash for volatility.",
        "Take profits & de-risk — Sentiment has decoupled from fundamentals; step aside.",
        "Wait for confirmed breakout — Do not anticipate; wait for higher weekly closes.",
        "Hedge with protective puts — Maintain exposure while insulating against drawdowns."
    ]
    fb_idx = 0
    for opt in options_out:
        if opt["text"] in seen:
            opt["text"] = fallback_alts[fb_idx % len(fallback_alts)]
            fb_idx += 1
        seen.add(opt["text"])

    return options_out

cleaned_questions = []

for q in pristine:
    stock = q["stock_name"]
    year = q["year"]
    period = q.get("period", "").strip()
    
    sit_clean = clean_pristine_situation(q)
    sit_lower = (sit_clean + " " + q.get("note", "")).lower()
    
    is_dip = any(k in sit_lower for k in ["panic", "fell", "dropped", "crash", "halved", "lost", "slump", "freefall"]) and not any(k in sit_lower for k in ["mania", "peak", "ran from", "bubble", "239%"])

    if is_dip:
        question_title = f"What's your move: do you buy the dip, or wait for the bottom?"
    else:
        question_title = f"What's your move: do you invest now, or wait for it to come down?"

    new_options = generate_trading_options(q["options"], is_dip)

    cleaned_questions.append({
        "id": q["id"],
        "stock_name": stock,
        "ticker": q["ticker"],
        "year": year,
        "period": period,
        "situation": sit_clean,
        "question": question_title,
        "options": new_options,
        "note": q["note"],
        "difficulty": q["difficulty"]
    })

with open(dest_path, "w") as f:
    json.dump(cleaned_questions, f, indent=2)

print(f"Successfully cleaned and transformed {len(cleaned_questions)} questions from pristine source!")
