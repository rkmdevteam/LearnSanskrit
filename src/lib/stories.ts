import fs from "node:fs";
import path from "node:path";

export type StoryPage = {
  image: string;
  alt: string;
  sanskrit: string;
  english: string;
  audio?: string;
};

export type Story = {
  slug: string;
  title: string;
  titleEnglish: string;
  description?: string;
  cover: string;
  pages: StoryPage[];
};

const STORIES_DIR = path.join(process.cwd(), "src", "content", "stories");

function readStory(file: string): Story {
  const story = JSON.parse(
    fs.readFileSync(path.join(STORIES_DIR, file), "utf8"),
  ) as Story;
  const expectedSlug = path.basename(file, ".json");

  if (story.slug !== expectedSlug) {
    throw new Error(`${file}: slug must be "${expectedSlug}"`);
  }
  if (!story.title || !story.cover || !story.pages?.length) {
    throw new Error(`${file}: title, cover and at least one page are required`);
  }
  story.pages.forEach((page, i) => {
    if (!page.image || !page.sanskrit || !page.english) {
      throw new Error(`${file}: page ${i + 1} needs image, sanskrit and english`);
    }
  });

  return story;
}

export function getAllStories(): Story[] {
  return fs
    .readdirSync(STORIES_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map(readStory);
}

export function getStory(slug: string): Story | undefined {
  return getAllStories().find((story) => story.slug === slug);
}
