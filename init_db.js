// Cloudflare D1 & SQLite Database Initializer and Infinite Question Generator
import { Database } from "bun:sqlite";
import fs from "fs";
import path from "path";

const dbPath = path.join(import.meta.dir, "database.sqlite");
const schemaSql = fs.readFileSync(path.join(import.meta.dir, "schema.sql"), "utf-8");
const stocks = JSON.parse(fs.readFileSync(path.join(import.meta.dir, "src/data/stocks.json"), "utf-8"));
const questions = JSON.parse(fs.readFileSync(path.join(import.meta.dir, "src/data/questions.json"), "utf-8"));

console.log("Initializing SQLite / Cloudflare D1 database at:", dbPath);
const db = new Database(dbPath);

// Execute schema
db.run("PRAGMA foreign_keys = OFF;");
db.exec(schemaSql);

// Seed stocks
const insertStock = db.prepare(`
  INSERT OR REPLACE INTO stocks (id, name, ticker, category, region, popularity, blurb, symbol, logo_url)
  VALUES ($id, $name, $ticker, $category, $region, $popularity, $blurb, $symbol, $logo_url)
`);

const tickerToId = new Map();

const insertAllStocks = db.transaction((stockList) => {
  for (const s of stockList) {
    const id = s.id || `stock-${s.ticker.toLowerCase()}`;
    tickerToId.set(s.ticker.toUpperCase(), id);
    insertStock.run({
      $id: id,
      $name: s.name,
      $ticker: s.ticker,
      $category: s.category,
      $region: s.region,
      $popularity: s.popularity,
      $blurb: s.blurb || null,
      $symbol: s.symbol || s.ticker.slice(0, 3),
      $logo_url: s.logo_url || null,
    });
  }
});
insertAllStocks(stocks);
console.log(`Seeded ${stocks.length} stocks into D1 database.`);

// Seed questions & options
const insertQuestion = db.prepare(`
  INSERT OR REPLACE INTO questions (id, stock_id, ticker, year, period, situation, question, note, difficulty)
  VALUES ($id, $stock_id, $ticker, $year, $period, $situation, $question, $note, $difficulty)
`);

const insertOption = db.prepare(`
  INSERT OR REPLACE INTO question_options (id, question_id, option_letter, option_text, is_correct)
  VALUES ($id, $question_id, $option_letter, $option_text, $is_correct)
`);

const LETTERS = ['A', 'B', 'C', 'D'];

const insertAllQuestions = db.transaction((qList) => {
  for (const q of qList) {
    const qId = q.id || crypto.randomUUID();
    const stockId = tickerToId.get(q.ticker.toUpperCase()) || `stock-${q.ticker.toLowerCase()}`;
    
    insertQuestion.run({
      $id: qId,
      $stock_id: stockId,
      $ticker: q.ticker,
      $year: q.year,
      $period: q.period || null,
      $situation: q.situation,
      $question: q.question,
      $note: q.note,
      $difficulty: q.difficulty,
    });

    q.options.forEach((opt, idx) => {
      insertOption.run({
        $id: `${qId}-opt-${idx}`,
        $question_id: qId,
        $option_letter: LETTERS[idx],
        $option_text: opt.text,
        $is_correct: opt.correct ? 1 : 0,
      });
    });
  }
});

insertAllQuestions(questions);
db.run("PRAGMA foreign_keys = ON;");
console.log(`Seeded ${questions.length} historical questions and ${questions.length * 4} options into D1.`);

const stockCount = db.query("SELECT COUNT(*) as count FROM stocks").get().count;
const questionCount = db.query("SELECT COUNT(*) as count FROM questions").get().count;
console.log(`Verified DB: ${stockCount} stocks, ${questionCount} questions ready.`);
