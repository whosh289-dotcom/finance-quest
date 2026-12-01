"""Retired one-off script. Run `python3 rebuild_question_bank.py` instead."""

raise SystemExit(
    "This legacy script is retired; it rewrote curated questions with regexes. "
    "Run `python3 rebuild_question_bank.py` to rebuild the bank."
)

import json
import re

questions_path = "/Users/bhaviksakarkar/Documents/Antigravity/trade-pulse-quiz/src/data/questions.json"

with open(questions_path) as f:
    questions = json.load(f)

def clean_situation(q):
    sit = q["situation"]
    stock = q["stock_name"]
    year = q["year"]
    period = q.get("period", "").strip()

    # Clean out any previous artifacts
    text = sit
    text = re.sub(r"^In (?:the )?[^:]+this happened to [^:]+:\s*", "", text)
    text = re.sub(r"^(This has played out before in the [^\.]+\.\s*|Same seasonal panic as now\.\s*)", "", text)
    text = re.sub(r"\s*(Do you [^?]+\?)\s*$", "", text)
    text = re.sub(r"^[A-Za-z\s]+,\s*\d{4}:\s*", "", text)
    text = re.sub(rf"^In {year}\s+", "", text)
    text = text.strip()

    if not text.lower().startswith(stock.lower()):
        text = f"{stock} {text}"

    if period:
        return f"During the {period} of {year}, {text}."
    else:
        return f"In {year}, {text}."

def transform_option(opt_text, is_dip, correct):
    raw = opt_text
    # strip existing prefixes if any
    if " — " in raw:
        raw = raw.split(" — ", 1)[1]
    
    raw_lower = raw.lower()

    if is_dip:
        # Dilemma: Buy the dip or wait for bottom?
        if any(w in raw_lower for w in ["doubled", "tripled", "gained", "rose", "rebound", "recovered", "ended 2020 near", "up 8", "up 7", "up 5", "high", "back near"]):
            return "Buy the dip — The selloff is an irrational panic; expect a rapid multi-month rebound."
        elif any(w in raw_lower for w in ["flat", "stayed under", "stayed below", "stayed flat", "years to regain"]):
            return "Stay on sidelines — The macroeconomic shock is deep; expect years of stagnant sideways trading."
        elif any(w in raw_lower for w in ["halved", "800", "10,000", "fell to", "another 30%", "crash", "bankrupt"]):
            return "Wait for the bottom — Selling volume is just starting; expect a second brutal leg down."
        elif any(w in raw_lower for w in ["slightly below", "ended slightly"]):
            return "Hold cautious cash — A partial relief rally will occur, but it won't fully clear pre-crisis levels."
        else:
            return "Wait on cash — Downside momentum remains dominant; wait for a confirmed base."
    else:
        # Dilemma: Invest now or wait for it to come down?
        if any(w in raw_lower for w in ["added", "gained", "surged", "171%", "34%", "rose", "100,000", "record", "doubled"]):
            return "Invest now — Fundamentals and secular demand are unstoppable; ride the rally higher."
        elif any(w in raw_lower for w in ["flat", "stayed", "sideways", "two years"]):
            return "Wait and see — Valuations are stretched to the limit; gains will freeze flat for the next cycle."
        elif any(w in raw_lower for w in ["50%", "60%", "73%", "crashed", "fell", "slumped", "dropped back to 2019", "dropped back to $150"]):
            return "Wait for it to come down — Euphoria has peaked; expect a punishing 50%+ correction."
        elif any(w in raw_lower for w in ["held above", "held"]):
            return "Scale in defensively — The asset has matured and will defend these high levels without crashing."
        else:
            return "Hold cash — The risk-reward is asymmetric to the downside; wait for cooler valuations."

# Let's ensure options within a question are diverse and unique
for q in questions:
    sit = clean_situation(q)
    q["situation"] = sit
    stock = q["stock_name"]
    year = q["year"]
    
    sit_lower = (sit + " " + q.get("note", "")).lower()
    is_dip = any(k in sit_lower for k in ["panic", "fell", "drop", "crash", "lost", "slump", "halv", "freefall", "freeze", "down"])

    if is_dip:
        q["question"] = f"What is your trading decision on {stock}?"
    else:
        q["question"] = f"What is your trading decision on {stock}?"

    transformed_options = []
    seen_texts = set()

    for idx, opt in enumerate(q["options"]):
        txt = transform_option(opt["text"], is_dip, opt["correct"])
        
        # Avoid duplicate options
        if txt in seen_texts:
            if idx == 1:
                txt = "Wait for a retest — The initial move is deceptive; wait for support to be confirmed."
            elif idx == 2:
                txt = "Trim exposure / Sell — Sentiment is diverging from underlying cash flows; de-risk immediately."
            else:
                txt = "Park in cash — The risk/reward ratio is unfavourable; wait on the sidelines."
        
        seen_texts.add(txt)
        transformed_options.append({
            "text": txt,
            "correct": opt["correct"]
        })

    q["options"] = transformed_options

with open(questions_path, "w") as f:
    json.dump(questions, f, indent=2)

print("Transformed all questions into logical trading theses!")
