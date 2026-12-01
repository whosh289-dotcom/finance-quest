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

# Let's inspect the current questions and design a transformation that turns each option into a realistic investor thesis
print(f"Total questions to transform: {len(questions)}")
