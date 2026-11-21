# LearnSanskrit

Read-along Sanskrit stories for children, built with Next.js 14 (App Router), React, TypeScript and Tailwind CSS.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build && npm start
```

## Project layout

| Path | Purpose |
| --- | --- |
| `src/content/stories/*.json` | One file per story (the file name is the story slug) |
| `public/stories/<slug>/` | Images (and later audio) for each story |
| `src/lib/stories.ts` | Loads and validates story files |
| `src/components/StoryReader.tsx` | Full-screen scroll-snap reader (progress bar, counter, keyboard navigation) |
| `src/app/page.tsx` | Home page listing all stories |
| `src/app/stories/[slug]/page.tsx` | Reader page for one story |
| `legacy/preview.html` | The original single-file prototype, kept for reference |

## Add a story

1. Put the images in `public/stories/<slug>/`.
2. Create `src/content/stories/<slug>.json`:

```json
{
  "slug": "<slug>",
  "title": "मम परिवारः",
  "titleEnglish": "My Family",
  "description": "Optional short description",
  "cover": "/stories/<slug>/cover.jpg",
  "pages": [
    {
      "image": "/stories/<slug>/page1.jpg",
      "alt": "Image description",
      "sanskrit": "एषः मम परिवारः अस्ति।",
      "english": "This is my family."
    }
  ]
}
```

The story appears on the home page and at `/stories/<slug>`. The build fails with a clear message if a required field is missing.

## Deploy

See [`deploy/README.md`](deploy/README.md). Set `BASE_PATH` (e.g. `/sanskrit`) at build time to serve the app under a sub-path.
