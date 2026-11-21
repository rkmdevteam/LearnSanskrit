import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryReader from "@/components/StoryReader";
import { getAllStories, getStory } from "@/lib/stories";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return getAllStories().map((story) => ({ slug: story.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const story = getStory(params.slug);
  return { title: story ? `${story.title} | Read Along` : "Story not found" };
}

export default function StoryPage({ params }: Props) {
  const story = getStory(params.slug);
  if (!story) notFound();
  return <StoryReader story={story} />;
}
