import { getDb } from "@/lib/db";
import { slugify } from "@/lib/stories";

export type GameCard = {
  image: string;
  text: string;
};

export type GameSummary = {
  id: number;
  slug: string;
  section: string;
  title: string;
  description: string;
  cover: string;
  level: number;
  visible: boolean;
  cardCount: number;
  updatedAt: string;
};

export type Game = GameSummary & { cards: GameCard[] };

export type GameInput = {
  slug: string;
  section: string;
  title: string;
  description: string;
  cover: string;
  level: number;
  visible: boolean;
  cards: GameCard[];
};

type GameRow = Omit<GameSummary, "visible"> & { visible: number };

const SUMMARY_SQL = `
  SELECT g.id, g.slug, g.section, g.title, g.description, g.cover,
         g.level, g.visible, g.updated_at AS updatedAt,
         (SELECT COUNT(*) FROM game_cards c WHERE c.game_id = g.id) AS cardCount
  FROM games g`;

const toSummary = (row: GameRow): GameSummary => ({
  ...row,
  visible: row.visible === 1,
});

export function listGames({ visibleOnly = false } = {}): GameSummary[] {
  const where = visibleOnly ? " WHERE g.visible = 1" : "";
  return (
    getDb()
      .prepare(`${SUMMARY_SQL}${where} ORDER BY g.section, g.created_at, g.id`)
      .all() as GameRow[]
  ).map(toSummary);
}

export function listGameSections(): string[] {
  return (
    getDb()
      .prepare("SELECT DISTINCT section FROM games ORDER BY section")
      .all() as { section: string }[]
  ).map((r) => r.section);
}

function withCards(row: GameRow | undefined): Game | undefined {
  if (!row) return undefined;
  const cards = getDb()
    .prepare(
      `SELECT image, text FROM game_cards WHERE game_id = ? ORDER BY position`,
    )
    .all(row.id) as GameCard[];
  return { ...toSummary(row), cards };
}

export function getGameBySlug(slug: string): Game | undefined {
  return withCards(
    getDb().prepare(`${SUMMARY_SQL} WHERE g.slug = ?`).get(slug) as
      | GameRow
      | undefined,
  );
}

export function getGameById(id: number): Game | undefined {
  return withCards(
    getDb().prepare(`${SUMMARY_SQL} WHERE g.id = ?`).get(id) as
      | GameRow
      | undefined,
  );
}

export function validateGame(input: GameInput): string | null {
  if (!input.section?.trim()) return "Section is required";
  if (!input.title?.trim()) return "Title is required";
  if (!input.cover) return "Cover image is required";
  if (
    input.level != null &&
    (!Number.isInteger(input.level) || input.level < 1 || input.level > 10)
  ) {
    return "Level must be a whole number between 1 and 10";
  }
  if (input.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(input.slug)) {
    return "URL name may only use a-z, 0-9 and dashes";
  }
  if (!input.cards?.length) return "Add at least one card";
  for (let i = 0; i < input.cards.length; i++) {
    const c = input.cards[i];
    if (!c.image) return `Card ${i + 1}: image is required`;
    if (!c.text?.trim()) return `Card ${i + 1}: text is required`;
  }
  return null;
}

function saveCards(gameId: number, cards: GameCard[]) {
  const db = getDb();
  db.prepare("DELETE FROM game_cards WHERE game_id = ?").run(gameId);
  const insert = db.prepare(
    `INSERT INTO game_cards (game_id, position, image, text)
     VALUES (?, ?, ?, ?)`,
  );
  cards.forEach((c, i) =>
    insert.run(gameId, i, c.image, c.text.trim()),
  );
}

function uniqueSlug(base: string, excludeId?: number): string {
  const db = getDb();
  const taken = (slug: string) =>
    db
      .prepare("SELECT 1 FROM games WHERE slug = ? AND id IS NOT ?")
      .get(slug, excludeId ?? null) !== undefined;
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function createGame(input: GameInput): number {
  const db = getDb();
  return db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO games (slug, section, title, description, cover, level, visible)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        input.section.trim(),
        input.title.trim(),
        input.description?.trim() ?? "",
        input.cover,
        input.level ?? 1,
        input.visible ? 1 : 0,
      );
    const id = Number(lastInsertRowid);
    const slug = uniqueSlug(input.slug || slugify(input.title) || `game-${id}`, id);
    db.prepare("UPDATE games SET slug = ? WHERE id = ?").run(slug, id);
    saveCards(id, input.cards);
    return id;
  })();
}

export function updateGame(id: number, input: GameInput): void {
  const db = getDb();
  db.transaction(() => {
    const slug = uniqueSlug(input.slug || slugify(input.title) || `game-${id}`, id);
    db.prepare(
      `UPDATE games SET slug = ?, section = ?, title = ?, description = ?, cover = ?,
         level = ?, visible = ?, updated_at = datetime('now') WHERE id = ?`,
    ).run(
      slug,
      input.section.trim(),
      input.title.trim(),
      input.description?.trim() ?? "",
      input.cover,
      input.level ?? 1,
      input.visible ? 1 : 0,
      id,
    );
    saveCards(id, input.cards);
  })();
}

export function patchGame(
  id: number,
  patch: { section?: string; visible?: boolean },
): boolean {
  const db = getDb();
  const sets: string[] = [];
  const values: (string | number)[] = [];
  if (patch.section !== undefined) {
    if (!patch.section.trim()) return false;
    sets.push("section = ?");
    values.push(patch.section.trim());
  }
  if (patch.visible !== undefined) {
    sets.push("visible = ?");
    values.push(patch.visible ? 1 : 0);
  }
  if (!sets.length) return false;
  const { changes } = db
    .prepare(
      `UPDATE games SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`,
    )
    .run(...values, id);
  return changes > 0;
}

export function deleteGame(id: number): boolean {
  return getDb().prepare("DELETE FROM games WHERE id = ?").run(id).changes > 0;
}
