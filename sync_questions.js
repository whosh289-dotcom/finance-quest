// Sync all questions from Cloudflare D1 SQLite database to src/data/questions.json
import { Database } from "bun:sqlite";
import fs from "fs";
import path from "path";

const dbPath = path.join(import.meta.dir, "database.sqlite");
const db = new Database(dbPath);

const questions = db.query(`
  SELECT q.id, s.name as stock_name, q.ticker, q.year, q.period, q.situation, q.question, q.note, q.difficulty
  FROM questions q
  JOIN stocks s ON q.stock_id = s.id
`).all();

const getOptions = db.prepare(`
  SELECT option_text as text, is_correct as correct
  FROM question_options
  WHERE question_id = ?
  ORDER BY option_letter ASC
`);

for (const q of questions) {
  const opts = getOptions.all(q.id);
  q.options = opts.map(o => ({
    text: o.text,
    correct: Boolean(o.correct)
  }));
}

const outPath = path.join(import.meta.dir, "src/data/questions.json");
fs.writeFileSync(outPath, JSON.stringify(questions, null, 2));
console.log(`Synced ${questions.length} questions from D1 SQLite database to ${outPath}`);
