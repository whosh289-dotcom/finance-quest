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

def clean_event(q):
    sit = q["situation"]
    stock = q["stock_name"]
    year = q["year"]
    period = q.get("period", "").strip()

    # Strip prefixes like "This has played out before in the year-end season. " or "Same seasonal panic as now. "
    cleaned = re.sub(r"^(This has played out before in the [^\.]+\.\s*|Same seasonal panic as now\.\s*)", "", sit)
    
    # Strip trailing dilemma questions
    cleaned = re.sub(r"\s*(Do you (?:buy at the peak|buy the dip|buy the fall|buy the washout),? or wait for (?:it to come down|the bottom)\?)\s*$", "", cleaned)
    
    # Strip redundant "March panic, 2020: " if it starts with it
    cleaned = re.sub(r"^[A-Za-z\s]+,\s*\d{4}:\s*", "", cleaned)
    
    cleaned = cleaned.strip()
    return cleaned

def determine_dilemma(q):
    sit = q["situation"].lower()
    if "peak" in sit or "mania" in sit or "all-time" in sit or "record" in sit or "gained" in sit or "ran" in sit:
        return "Do you invest now, or wait for it to come down?"
    elif "dip" in sit or "panic" in sit or "crash" in sit or "fell" in sit or "lost" in sit or "halved" in sit or "freefall" in sit:
        return "Do you buy the dip now, or wait for the bottom?"
    else:
        return "Do you invest now, or wait for it to come down?"

def determine_option_action(opt_text, is_dip_dilemma):
    t = opt_text.lower()
    # Check if text already has action prefix
    if " — " in opt_text:
        return opt_text
    
    if any(w in t for w in ["gain", "added", "surged", "rose", "doubled", "tripled", "rebounded", "recovered", "hit", "crossed", "soared", "up 8", "up 7", "up 5", "up 3", "up 1"]):
        action = "Buy the dip" if is_dip_dilemma else "Invest now"
    elif any(w in t for w in ["flat", "stayed under", "stayed below", "stayed flat", "went sideways"]):
        action = "Wait and see"
    elif any(w in t for w in ["halved", "fell", "dropped", "crashed", "lost", "bankrupt", "slumped", "down"]):
        action = "Wait for the bottom" if is_dip_dilemma else "Wait for it to come down"
    else:
        action = "Hold off"
        
    return f"{action} — {opt_text}"

updated_count = 0
for q in questions:
    event = clean_event(q)
    period = q.get("period", "").strip()
    year = q["year"]
    stock = q["stock_name"]

    # Build rich scenario description
    if period:
        q["situation"] = f"In the {period} of {year}, this happened to {stock}: {event}"
    else:
        q["situation"] = f"In {year}, this happened to {stock}: {event}"

    dilemma = determine_dilemma(q)
    q["question"] = dilemma
    is_dip = "dip" in dilemma.lower()

    # Update option texts to include active trader action
    new_options = []
    for opt in q["options"]:
        # Only prefix if not already prefixed
        new_text = determine_option_action(opt["text"], is_dip)
        new_options.append({
            "text": new_text,
            "correct": opt["correct"]
        })
    q["options"] = new_options
    updated_count += 1

with open(questions_file, "w") as f:
    json.dump(questions, f, indent=2)

print(f"Successfully updated {updated_count} questions in questions.json!")
