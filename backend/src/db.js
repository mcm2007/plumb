import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { SEED_PUZZLES } from './seedData.js';
import { validatePuzzle } from './validator.js';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATA_DIR = process.env.PLUMB_DATA_DIR || path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'plumb.sqlite');

let dbInstance = null;
let sqliteDriverName = 'unknown';

function openSqlite(dbPath) {
  try {
    const BetterSqlite3 = require('better-sqlite3');
    const db = new BetterSqlite3(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    sqliteDriverName = 'better-sqlite3';
    return db;
  } catch {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');
    sqliteDriverName = 'node:sqlite';
    return db;
  }
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Generates realistic baseline anonymous scores for a 5-round puzzle so the real-time
 * percentile ("Melhor do que X% dos jogadores hoje") feels authentic from day 1.
 */
function seedBaselineSubmissions(db, puzzleDate, puzzle) {
  const existing = db
    .prepare('SELECT COUNT(*) as cnt FROM submissions WHERE puzzle_date = ?')
    .get(puzzleDate);
  if (existing && existing.cnt > 0) return;

  const insert = db.prepare(`
    INSERT INTO submissions (puzzle_date, session_uuid, total_score, guesses_json)
    VALUES (?, ?, ?, ?)
  `);

  let seed = puzzle.puzzle_number * 9973 + 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const randNormal = (mean, std) => {
    const u1 = Math.max(0.0001, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.round(mean + z * std);
  };

  // Mean difficulty drops gradually from 2 layers (r1) to 6 layers (r5)
  const roundProfiles = [
    { id: 'r1', mean: 88, std: 9 },
    { id: 'r2', mean: 82, std: 11 },
    { id: 'r3', mean: 76, std: 12 },
    { id: 'r4', mean: 70, std: 13 },
    { id: 'r5', mean: 64, std: 14 },
  ];

  for (let i = 0; i < 32; i++) {
    const roundsObj = {};
    let total = 0;
    for (const prof of roundProfiles) {
      const s = Math.max(30, Math.min(100, randNormal(prof.mean, prof.std)));
      roundsObj[prof.id] = { score: s };
      total += s;
    }
    insert.run(
      puzzleDate,
      `baseline-${puzzleDate}-${i}`,
      total,
      JSON.stringify({ baseline: true, rounds: roundsObj })
    );
  }
}

function needsReseedForFiveRounds(db) {
  const row = db.prepare('SELECT data_json FROM puzzles LIMIT 1').get();
  if (!row) return true;
  try {
    const parsed = JSON.parse(row.data_json);
    return !Array.isArray(parsed.rounds) || parsed.rounds.length !== 5;
  } catch {
    return true;
  }
}

export function initDb() {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = openSqlite(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS puzzles (
      date TEXT PRIMARY KEY,
      puzzle_number INTEGER NOT NULL,
      data_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published'
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      puzzle_date TEXT NOT NULL,
      session_uuid TEXT NOT NULL,
      total_score INTEGER NOT NULL DEFAULT 0,
      guesses_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_puzzle_date ON submissions(puzzle_date);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_date_session ON submissions(puzzle_date, session_uuid);

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL,
      session_uuid TEXT NOT NULL,
      puzzle_date TEXT,
      round_id TEXT,
      device_type TEXT,
      referrer TEXT,
      meta_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_event_created ON analytics_events(event_name, created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_uuid, created_at);
  `);

  if (needsReseedForFiveRounds(db)) {
    db.exec('DELETE FROM submissions; DELETE FROM puzzles;');
    const today = getTodayIsoDate();
    const insertPuzzle = db.prepare(`
      INSERT OR REPLACE INTO puzzles (date, puzzle_number, data_json, status)
      VALUES (?, ?, ?, 'published')
    `);

    const totalSeeds = SEED_PUZZLES.length;
    SEED_PUZZLES.forEach((seedPuzzle, idx) => {
      const offset = idx - (totalSeeds - 1);
      const dateStr = addDaysIso(today, offset);
      const fullPuzzle = {
        date: dateStr,
        puzzle_number: seedPuzzle.puzzle_number,
        rounds: seedPuzzle.rounds,
      };
      const check = validatePuzzle(fullPuzzle);
      if (!check.valid) {
        throw new Error(`Invalid seed puzzle #${seedPuzzle.puzzle_number}: ${check.errors.join('; ')}`);
      }
      insertPuzzle.run(dateStr, fullPuzzle.puzzle_number, JSON.stringify(fullPuzzle));
      seedBaselineSubmissions(db, dateStr, fullPuzzle);
    });
  }

  dbInstance = db;
  return db;
}

export function getDb() {
  if (!dbInstance) return initDb();
  return dbInstance;
}

export function getSqliteDriverName() {
  return sqliteDriverName;
}
