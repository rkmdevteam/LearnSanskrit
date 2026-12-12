import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

export const DATA_DIR = path.resolve(process.env.DATA_DIR ?? "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const SEED_DIR = path.join(process.cwd(), "src", "content", "stories");
const SEED_GAMES_DIR = path.join(process.cwd(), "src", "content", "games");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL,
  audio TEXT,
  level INTEGER NOT NULL DEFAULT 1,
  visible INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  image TEXT NOT NULL,
  sanskrit TEXT NOT NULL,
  translation TEXT NOT NULL DEFAULT '',
  audio_start REAL,
  audio_end REAL
);
CREATE INDEX IF NOT EXISTS pages_story ON pages(story_id, position);
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  visible INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS game_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  image TEXT NOT NULL,
  text TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS game_cards_game ON game_cards(game_id, position);
`;

type SeedStory = {
  slug: string;
  section: string;
  title: string;
  description?: string;
  cover: string;
  audio?: string;
  level?: number;
  language?: "sa" | "en";
  pages: {
    image: string;
    sanskrit: string;
    translation: string;
    audioStart?: number;
    audioEnd?: number;
  }[];
};

function seed(db: Database.Database) {
  if (!fs.existsSync(SEED_DIR)) return;
  const insertStory = db.prepare(
    `INSERT INTO stories (slug, section, title, description, cover, audio, level, language, visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  );
  const insertPage = db.prepare(
    `INSERT INTO pages (story_id, position, image, sanskrit, translation, audio_start, audio_end)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const file of fs.readdirSync(SEED_DIR).sort()) {
    if (!file.endsWith(".json")) continue;
    const s = JSON.parse(
      fs.readFileSync(path.join(SEED_DIR, file), "utf8"),
    ) as SeedStory;
    const { lastInsertRowid } = insertStory.run(
      s.slug,
      s.section,
      s.title,
      s.description ?? "",
      s.cover,
      s.audio ?? null,
      s.level ?? 1,
      s.language ?? "sa",
    );
    s.pages.forEach((p, i) =>
      insertPage.run(
        lastInsertRowid,
        i,
        p.image,
        p.sanskrit,
        p.translation,
        p.audioStart ?? null,
        p.audioEnd ?? null,
      ),
    );
  }
}

type SeedGame = {
  slug: string;
  section: string;
  title: string;
  description?: string;
  cover: string;
  level?: number;
  cards: { image: string; text: string }[];
};

function seedGames(db: Database.Database) {
  if (!fs.existsSync(SEED_GAMES_DIR)) return;
  const insertGame = db.prepare(
    `INSERT INTO games (slug, section, title, description, cover, level, visible)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
  );
  const insertCard = db.prepare(
    `INSERT INTO game_cards (game_id, position, image, text)
     VALUES (?, ?, ?, ?)`,
  );
  for (const file of fs.readdirSync(SEED_GAMES_DIR).sort()) {
    if (!file.endsWith(".json")) continue;
    const s = JSON.parse(
      fs.readFileSync(path.join(SEED_GAMES_DIR, file), "utf8"),
    ) as SeedGame;
    const { lastInsertRowid } = insertGame.run(
      s.slug,
      s.section,
      s.title,
      s.description ?? "",
      s.cover,
      s.level ?? 1,
    );
    s.cards.forEach((c, i) =>
      insertCard.run(lastInsertRowid, i, c.image, c.text),
    );
  }
}

function open(): Database.Database {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new Database(path.join(DATA_DIR, "learnsanskrit.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  const cols = db.prepare("PRAGMA table_info(stories)").all() as {
    name: string;
  }[];
  if (!cols.some((c) => c.name === "level")) {
    db.exec("ALTER TABLE stories ADD COLUMN level INTEGER NOT NULL DEFAULT 1");
  }
  if (!cols.some((c) => c.name === "language")) {
    db.exec("ALTER TABLE stories ADD COLUMN language TEXT NOT NULL DEFAULT 'sa'");
  }
  const pageCols = db.prepare("PRAGMA table_info(pages)").all() as {
    name: string;
  }[];
  if (!pageCols.some((c) => c.name === "english")) {
    db.exec("ALTER TABLE pages ADD COLUMN english TEXT NOT NULL DEFAULT ''");
  }
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM stories").get() as {
    n: number;
  };
  if (n === 0) db.transaction(seed)(db);
  const { g } = db.prepare("SELECT COUNT(*) AS g FROM games").get() as {
    g: number;
  };
  if (g === 0) db.transaction(seedGames)(db);
  return db;
}

const globalForDb = globalThis as unknown as { db?: Database.Database };

export function getDb(): Database.Database {
  if (!globalForDb.db) globalForDb.db = open();
  return globalForDb.db;
}
