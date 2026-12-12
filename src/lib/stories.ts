import { getDb } from "@/lib/db";

export type StoryLanguage = "sa" | "en";

export type StoryPage = {
  image: string;
  sanskrit: string;
  english: string;
  audioStart: number | null;
  audioEnd: number | null;
};

export type StorySummary = {
  id: number;
  slug: string;
  section: string;
  title: string;
  description: string;
  cover: string;
  audio: string | null;
  level: number;
  language: StoryLanguage;
  visible: boolean;
  pageCount: number;
  updatedAt: string;
};

export type Story = StorySummary & { pages: StoryPage[] };

export type StoryInput = {
  slug: string;
  section: string;
  title: string;
  description: string;
  cover: string;
  audio: string | null;
  level: number;
  language?: StoryLanguage;
  visible: boolean;
  pages: StoryPage[];
};

type StoryRow = Omit<StorySummary, "visible"> & { visible: number };

const SUMMARY_SQL = `
  SELECT s.id, s.slug, s.section, s.title, s.description, s.cover, s.audio,
         s.level, s.language, s.visible, s.updated_at AS updatedAt,
         (SELECT COUNT(*) FROM pages p WHERE p.story_id = s.id) AS pageCount
  FROM stories s`;

const toSummary = (row: StoryRow): StorySummary => ({
  ...row,
  visible: row.visible === 1,
});

export function listStories({ visibleOnly = false } = {}): StorySummary[] {
  const where = visibleOnly ? " WHERE s.visible = 1" : "";
  return (
    getDb()
      .prepare(`${SUMMARY_SQL}${where} ORDER BY s.section, s.created_at, s.id`)
      .all() as StoryRow[]
  ).map(toSummary);
}

export function listSections(): string[] {
  return (
    getDb()
      .prepare("SELECT DISTINCT section FROM stories ORDER BY section")
      .all() as { section: string }[]
  ).map((r) => r.section);
}

function withPages(row: StoryRow | undefined): Story | undefined {
  if (!row) return undefined;
  const pages = getDb()
    .prepare(
      `SELECT image, sanskrit,
              COALESCE(NULLIF(english, ''), NULLIF(translation, ''), '') AS english,
              audio_start AS audioStart, audio_end AS audioEnd
       FROM pages WHERE story_id = ? ORDER BY position`,
    )
    .all(row.id) as StoryPage[];
  return { ...toSummary(row), pages };
}

export function getStoryBySlug(slug: string): Story | undefined {
  return withPages(
    getDb().prepare(`${SUMMARY_SQL} WHERE s.slug = ?`).get(slug) as
      | StoryRow
      | undefined,
  );
}

export function getStoryById(id: number): Story | undefined {
  return withPages(
    getDb().prepare(`${SUMMARY_SQL} WHERE s.id = ?`).get(id) as
      | StoryRow
      | undefined,
  );
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);

export function validateStory(input: StoryInput): string | null {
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
  if (!input.pages?.length) return "Add at least one page";
  const language = input.language ?? "sa";
  for (let i = 0; i < input.pages.length; i++) {
    const p = input.pages[i];
    const n = i + 1;
    if (!p.image) return `Page ${n}: image is required`;
    if (language === "en" ? !p.english?.trim() : !p.sanskrit?.trim()) {
      return `Page ${n}: ${language === "en" ? "English" : "Sanskrit"} text is required`;
    }
    const hasStart = p.audioStart !== null && p.audioStart !== undefined;
    const hasEnd = p.audioEnd !== null && p.audioEnd !== undefined;
    if (hasStart !== hasEnd) return `Page ${n}: set both audio start and end`;
    if (hasStart) {
      if (!input.audio) return `Page ${n}: upload the story audio first`;
      if (!isNum(p.audioStart) || !isNum(p.audioEnd) || p.audioStart! < 0) {
        return `Page ${n}: audio times must be numbers`;
      }
      if (p.audioEnd! <= p.audioStart!) {
        return `Page ${n}: audio end must be after start`;
      }
    }
  }
  return null;
}

function savePages(storyId: number, pages: StoryPage[]) {
  const db = getDb();
  db.prepare("DELETE FROM pages WHERE story_id = ?").run(storyId);
  const insert = db.prepare(
    `INSERT INTO pages (story_id, position, image, sanskrit, english, translation, audio_start, audio_end)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  pages.forEach((p, i) => {
    const english = p.english?.trim() ?? "";
    insert.run(
      storyId,
      i,
      p.image,
      p.sanskrit.trim(),
      english,
      english,
      p.audioStart ?? null,
      p.audioEnd ?? null,
    );
  });
}

function uniqueSlug(base: string, excludeId?: number): string {
  const db = getDb();
  const taken = (slug: string) =>
    db
      .prepare("SELECT 1 FROM stories WHERE slug = ? AND id IS NOT ?")
      .get(slug, excludeId ?? null) !== undefined;
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function createStory(input: StoryInput): number {
  const db = getDb();
  return db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO stories (slug, section, title, description, cover, audio, level, language, visible)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        input.section.trim(),
        input.title.trim(),
        input.description?.trim() ?? "",
        input.cover,
        input.audio,
        input.level ?? 1,
        input.language ?? "sa",
        input.visible ? 1 : 0,
      );
    const id = Number(lastInsertRowid);
    const slug = uniqueSlug(input.slug || slugify(input.title) || `story-${id}`, id);
    db.prepare("UPDATE stories SET slug = ? WHERE id = ?").run(slug, id);
    savePages(id, input.pages);
    return id;
  })();
}

export function updateStory(id: number, input: StoryInput): void {
  const db = getDb();
  db.transaction(() => {
    const slug = uniqueSlug(input.slug || slugify(input.title) || `story-${id}`, id);
    db.prepare(
      `UPDATE stories SET slug = ?, section = ?, title = ?, description = ?, cover = ?,
         audio = ?, level = ?, language = ?, visible = ?, updated_at = datetime('now') WHERE id = ?`,
    ).run(
      slug,
      input.section.trim(),
      input.title.trim(),
      input.description?.trim() ?? "",
      input.cover,
      input.audio,
      input.level ?? 1,
      input.language ?? "sa",
      input.visible ? 1 : 0,
      id,
    );
    savePages(id, input.pages);
  })();
}

export function patchStory(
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
      `UPDATE stories SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`,
    )
    .run(...values, id);
  return changes > 0;
}

export function deleteStory(id: number): boolean {
  return getDb().prepare("DELETE FROM stories WHERE id = ?").run(id).changes > 0;
}
