"""Rebuild the quiz question bank from a curated set of real market episodes.

The old bank mixed a handful of real events with 1,000 randomly generated
scenarios. Those scenarios paired assets with years and catalysts that never
happened (Bitcoin in 2008, Palantir in 1981, crude oil reporting earnings, ...)
and often marked a thesis as correct that contradicted its own explanation.

This script is the single source of truth:
  src/data/scenarios.json  ->  src/data/questions.json  ->  database.sqlite

Every scenario gets one question per difficulty. Questions keep the exact same
shape the UI already consumes, so no component changes are needed.
"""

import json
import sqlite3
from pathlib import Path

from context_backgrounds import BACKGROUNDS

ROOT = Path(__file__).resolve().parent
SCENARIOS_PATH = ROOT / "src" / "data" / "scenarios.json"
STOCKS_PATH = ROOT / "src" / "data" / "stocks.json"
QUESTIONS_PATH = ROOT / "src" / "data" / "questions.json"
PLAYABLE_PATH = ROOT / "src" / "data" / "playable-tickers.json"
QUIZ_DATA_DIR = ROOT / "public" / "quiz-data-curated"
DB_PATH = ROOT / "database.sqlite"

DIP_QUESTION = "What's your move: do you buy the dip, or wait for the bottom?"
PEAK_QUESTION = "What's your move: do you invest now, or wait for it to come down?"

# Each outcome describes what actually happened after the scenario. The correct
# thesis is the one whose prediction matches the note; the three wrong theses
# each predict a different outcome. Difficulty changes how subtle the traps are,
# never the underlying facts.
OUTCOMES = {
    "v_rebound": {
        "kind": "dip",
        "correct": "Buy the dip — The selling has overshot the fundamentals; expect a strong multi-month recovery.",
        "wrongs": {
            "easy": [
                "Wait for the bottom — Selling will keep accelerating; expect another 40% leg down.",
                "Stay on sidelines — The business is permanently impaired; expect years of flat prices.",
                "Sell to cut losses — The downtrend has further to run; exit before the next drop.",
            ],
            "medium": [
                "Wait for the bottom — Volume confirms distribution; a deeper capitulation is still ahead.",
                "Hold cash — Shocks like this usually take a decade to work through; there is no rush.",
                "Take profits & de-risk — Any bounce is a chance to reduce exposure before renewed weakness.",
            ],
            "hard": [
                "Wait for the bottom — Forced deleveraging means the first bounce will fail and make a lower low.",
                "Stay on sidelines — The balance-sheet damage will keep a lid on prices for years.",
                "Sell to cut losses — Liquidity is evaporating; protect capital and avoid the next wave.",
            ],
        },
    },
    "kept_falling": {
        "kind": "dip",
        "correct": "Wait for the bottom — The negative catalyst is still unfolding; expect lower prices before a real base forms.",
        "wrongs": {
            "easy": [
                "Buy the dip — This is a classic panic low; expect a quick V-shaped recovery.",
                "Invest now — Fundamentals are intact and the prior highs will return within months.",
                "Scale in gradually — Valuations are attractive now; add in tranches into the weakness.",
            ],
            "medium": [
                "Buy the dip — Panic lows like this are usually bought within weeks.",
                "Invest now — The current price already discounts all of the bad news.",
                "Scale in gradually — Start a position now; further downside is limited.",
            ],
            "hard": [
                "Buy the dip — Forced selling is exhausted and the rebound will be violent.",
                "Invest now — The long-term story is unchanged, so the recent drop is irrelevant.",
                "Scale in gradually — Buy in thirds now; the worst is already behind us.",
            ],
        },
    },
    "partial_recovery": {
        "kind": "dip",
        "correct": "Buy the dip — The selling looks overdone, but the recovery is uneven; expect a choppy climb back over the next year.",
        "wrongs": {
            "easy": [
                "Wait for the bottom — Another crash well below these levels is inevitable.",
                "Stay on sidelines — The asset will not recover at all; avoid it entirely.",
                "Invest now — This is the exact low; a new record is weeks away.",
            ],
            "medium": [
                "Wait for the bottom — A deeper capitulation is still ahead.",
                "Hold cash — The rebound will take years to arrive, so there is no rush.",
                "Invest now — The worst is over and the uptrend resumes immediately.",
            ],
            "hard": [
                "Wait for the bottom — A second, deeper leg down is still coming.",
                "Take profits & de-risk — Sell into any strength; this is a dead asset.",
                "Hold cash — The bounce will fail and prices will drift lower for years.",
            ],
        },
    },
    "dead_cat": {
        "kind": "dip",
        "correct": "Wait for the bottom — Any bounce is likely to be weak and fail to reclaim pre-shock highs.",
        "wrongs": {
            "easy": [
                "Buy the dip — Expect a rapid full recovery to new highs within months.",
                "Invest now — The selloff was a one-day glitch; the uptrend resumes immediately.",
                "Scale in gradually — Cheap prices guarantee a strong recovery.",
            ],
            "medium": [
                "Buy the dip — The rebound will be swift and complete.",
                "Invest now — Fundamentals guarantee a quick return to the old high.",
                "Buy the first bounce — The initial bounce always marks the low.",
            ],
            "hard": [
                "Buy the dip — Markets always V-bottom after shocks like this.",
                "Invest now — The long-term story makes the current price irrelevant.",
                "Scale in gradually — The first bounce is the start of a new bull market.",
            ],
        },
    },
    "slow_recovery": {
        "kind": "dip",
        "correct": "Wait for the bottom — The damage from this episode will keep the stock range-bound for years.",
        "wrongs": {
            "easy": [
                "Buy the dip — It will be back at the old high within a year.",
                "Invest now — This is the bottom; expect a fast recovery.",
                "Scale in gradually — The long-awaited recovery starts right here.",
            ],
            "medium": [
                "Buy the dip — The current price is a gift; the rebound will be sharp.",
                "Invest now — The selloff is a temporary overreaction to a strong franchise.",
                "Buy the first bounce — The first bounce will quickly reclaim the old high.",
            ],
            "hard": [
                "Buy the dip — A strong balance sheet guarantees a quick return to the prior peak.",
                "Invest now — The market is missing how quickly earnings will recover.",
                "Scale in gradually — Fresh demand will lift the stock out of its range immediately.",
            ],
        },
    },
    "continued_rally": {
        "kind": "peak",
        "correct": "Invest now — Underlying demand and momentum support higher prices; ride the trend.",
        "wrongs": {
            "easy": [
                "Wait for it to come down — Euphoria has peaked; expect a sharp 50% crash.",
                "Wait and see — The good news is fully priced; expect years of flat trading.",
                "Take profits & de-risk — Sentiment has outrun fundamentals; step aside.",
            ],
            "medium": [
                "Wait for it to come down — Valuations are stretched and a big correction is due.",
                "Wait and see — The rally will stall here and go nowhere for a while.",
                "Sell short — This move is pure speculation and will unwind quickly.",
            ],
            "hard": [
                "Wait for it to come down — Marginal buyers are exhausted; a mean reversion is imminent.",
                "Take profits & de-risk — The risk-reward no longer justifies staying invested.",
                "Wait and see — The next year will be a consolidation, not an extension.",
            ],
        },
    },
    "peaked_fell": {
        "kind": "peak",
        "correct": "Wait for it to come down — The price has run ahead of what the fundamentals support; expect a steep mean reversion.",
        "wrongs": {
            "easy": [
                "Invest now — Momentum and mainstream adoption will drive another leg higher.",
                "Scale in gradually — This is a new permanent plateau; add on any dip.",
                "Buy the dip — Any pullback is a brief chance to buy lower before new highs.",
            ],
            "medium": [
                "Invest now — The trend is your friend; this time the rally keeps compounding.",
                "Scale in gradually — Strong demand will absorb all selling at these levels.",
                "Wait and see — Institutional money will hold prices flat rather than break them.",
            ],
            "hard": [
                "Invest now — This valuation is simply the new normal for a business this strong.",
                "Scale in gradually — Strong demand will absorb any selling at these levels.",
                "Buy the dip — A shallow pullback is the last chance before the next melt-up.",
            ],
        },
    },
    "flat_after_rally": {
        "kind": "peak",
        "correct": "Wait for it to come down — The easy gains are behind; expect a long stretch of flat-to-lower prices before the next leg.",
        "wrongs": {
            "easy": [
                "Invest now — The same pace of gains will repeat; ride the trend higher.",
                "Buy the dip — Any pullback will be shallow and quickly make new highs.",
                "Scale in gradually — The momentum is just getting started; add aggressively.",
            ],
            "medium": [
                "Invest now — The same supportive conditions will keep compounding returns.",
                "Buy the dip — This is a minor pause in a powerful secular uptrend.",
                "Wait for confirmed breakout — Fresh highs are imminent; buy after the next breakout.",
            ],
            "hard": [
                "Invest now — The re-rating has further to run as new buyers arrive.",
                "Scale in gradually — The fundamentals support another year of outsized returns.",
                "Buy the dip — A quick consolidation will resolve higher.",
            ],
        },
    },
}

TIERS = ("easy", "medium", "hard")


def slug(value: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in value.lower()).strip("-")


def full_situation(scenario: dict) -> str:
    """Situation plus a plain-language explanation of the event.

    The extra sentence means a reader never needs outside market history: the
    reason for the move is stated in words on the screen.
    """
    situation = scenario["situation"].strip()
    background = BACKGROUNDS.get(scenario["period"])
    if not background:
        raise ValueError(f"No plain-language background for period {scenario['period']!r}")
    return f"{situation} {background}"


def build_questions(scenarios, stocks):
    names = {stock["ticker"]: stock["name"] for stock in stocks}
    questions = []

    for index, scenario in enumerate(scenarios):
        ticker = scenario["ticker"]
        if ticker not in names:
            raise ValueError(f"Scenario {index} uses unknown ticker {ticker!r}")

        outcome = OUTCOMES.get(scenario["outcome"])
        if outcome is None:
            raise ValueError(f"Scenario {index} has unknown outcome {scenario['outcome']!r}")

        dilemma = DIP_QUESTION if outcome["kind"] == "dip" else PEAK_QUESTION

        for tier_index, tier in enumerate(TIERS):
            raw_options = [outcome["correct"], *outcome["wrongs"][tier]]
            # Keep only the action phrase. The reasoning and the setup were
            # redundant once the scenario box is shown above the choices.
            options = [
                {
                    "text": text.split(" — ", 1)[0],
                    "correct": text == outcome["correct"],
                }
                for text in raw_options
            ]
            # Rotate so the right answer is spread across all four positions.
            rotate = (index + tier_index) % 4
            options = options[rotate:] + options[:rotate]

            questions.append(
                {
                    "id": f"cur-{slug(ticker)}-{scenario['year']}-{index:03d}-{tier}",
                    "stock_name": names[ticker],
                    "ticker": ticker,
                    "year": scenario["year"],
                    "period": scenario["period"],
                    "situation": full_situation(scenario),
                    "question": dilemma,
                    "note": scenario["note"],
                    "difficulty": tier,
                    "options": options,
                }
            )

    return questions


def validate(questions):
    seen_ids = set()
    for question in questions:
        if question["id"] in seen_ids:
            raise ValueError(f"Duplicate question id: {question['id']}")
        seen_ids.add(question["id"])

        if len(question["options"]) != 4:
            raise ValueError(f"{question['id']} does not have four options")

        texts = [option["text"] for option in question["options"]]
        if len(set(texts)) != 4:
            raise ValueError(f"{question['id']} has duplicate option text")
        if sum(1 for option in question["options"] if option["correct"]) != 1:
            raise ValueError(f"{question['id']} does not have exactly one answer")


def sync_database(questions):
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("DELETE FROM question_options")
        connection.execute("DELETE FROM questions")
        connection.executemany(
            """
            INSERT INTO questions
                (id, stock_id, ticker, year, period, situation, question, note, difficulty)
            VALUES (?, (SELECT id FROM stocks WHERE ticker = ?), ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    q["id"],
                    q["ticker"],
                    q["ticker"],
                    q["year"],
                    q["period"],
                    q["situation"],
                    q["question"],
                    q["note"],
                    q["difficulty"],
                )
                for q in questions
            ],
        )
        connection.executemany(
            "INSERT INTO question_options (id, question_id, option_letter, option_text, is_correct) VALUES (?, ?, ?, ?, ?)",
            [
                (
                    f"{q['id']}-opt-{index}",
                    q["id"],
                    "ABCD"[index],
                    option["text"],
                    int(option["correct"]),
                )
                for q in questions
                for index, option in enumerate(q["options"])
            ],
        )


def main():
    scenarios = json.loads(SCENARIOS_PATH.read_text(encoding="utf-8"))
    stocks = json.loads(STOCKS_PATH.read_text(encoding="utf-8"))

    questions = build_questions(scenarios, stocks)
    validate(questions)

    QUESTIONS_PATH.write_text(
        json.dumps(questions, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    sync_database(questions)

    # Tickers that actually have a round: hand-written D1 questions or the
    # curated price-history rounds in public/quiz-data-curated. The Random
    # option picks from this list so it never lands on an asset with no questions.
    def asset_key(ticker: str) -> str:
        return "".join(c if c.isalnum() else "_" for c in ticker).upper()

    generated = {
        stock["ticker"]
        for stock in stocks
        if (QUIZ_DATA_DIR / f"{asset_key(stock['ticker'])}.json").exists()
    }
    playable = sorted({q["ticker"] for q in questions} | generated)
    PLAYABLE_PATH.write_text(
        json.dumps(playable, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    tiers = {tier: 0 for tier in TIERS}
    for question in questions:
        tiers[question["difficulty"]] += 1
    print(f"Rebuilt {len(questions)} questions from {len(scenarios)} real episodes: {tiers}")
    print(f"Wrote {QUESTIONS_PATH} and synced {DB_PATH}")


if __name__ == "__main__":
    main()
