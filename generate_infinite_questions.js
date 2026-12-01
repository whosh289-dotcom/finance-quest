// Retired: random scenario generation produced impossible market histories
// (assets paired with years and catalysts that never happened) and answers
// that contradicted their own explanations.
//
// The question bank now comes from a curated catalogue of real episodes:
//   src/data/scenarios.json
//
// Rebuild the bank and its SQLite mirror with:
//   python3 rebuild_question_bank.py
//
// This script intentionally makes no changes to the database.

console.log(
  'Random question generation is disabled. Run `python3 rebuild_question_bank.py` to rebuild the curated bank.'
);
