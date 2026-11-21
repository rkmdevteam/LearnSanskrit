import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import StoryReader from "@/components/StoryReader";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { getStoryBySlug } from "@/lib/stories";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

async function findStory(slug: string) {
  const story = getStoryBySlug(slug);
  if (!story) return undefined;
  if (story.visible) return story;
  const isAdmin = await verifySessionToken(cookies().get(SESSION_COOKIE)?.value);
  return isAdmin ? story : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const story = await findStory(params.slug);
  return { title: story ? `${story.title} | Read Along` : "Story not found" };
}

export default async function StoryPage({ params }: Props) {
  const story = await findStory(params.slug);
  if (!story) notFound();
  return <StoryReader story={story} />;
}
