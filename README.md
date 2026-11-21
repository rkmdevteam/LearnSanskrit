# LearnSanskrit

Read-along Sanskrit stories for children, built with Next.js 14 (App Router), React, TypeScript and Tailwind CSS.

## Run locally

Requires Node.js 20+.

```bash
npm install
ADMIN_USERNAME=admin ADMIN_PASSWORD=secret npm run dev   # http://localhost:3000, admin at /admin
npm run lint
npm run build && npm start
```

## Project layout

| Path | Purpose |
| --- | --- |
| `src/lib/db.ts` | SQLite database (`$DATA_DIR/learnsanskrit.db`, default `./data`); seeds `src/content/stories/*.json` into an empty database |
| `src/lib/stories.ts` | Story queries and validation |
| `src/app/admin/` | Admin login, dashboard and story editor (protected by `src/middleware.ts`) |
| `src/app/api/admin/` | Upload and story create/update/delete APIs |
| `src/app/media/` | Serves uploaded files from `$DATA_DIR/uploads` |
| `public/stories/<slug>/` | Images (and later audio) for each story |
| `src/components/StoryReader.tsx` | Full-screen scroll-snap reader (progress bar, counter, keyboard navigation) |
| `src/app/page.tsx` | Home page listing all stories |
| `src/app/stories/[slug]/page.tsx` | Reader page for one story |
| `legacy/preview.html` | The original single-file prototype, kept for reference |

## Add a story

Log in at `/admin` and click **New story**: section, title, short description, cover image, one audio file for the whole story, and pages (image, Sanskrit text, translation, audio start/end seconds). Each page's 🔊 button plays only its part of the audio.

## Deploy

See [`deploy/README.md`](deploy/README.md). Set `BASE_PATH` (e.g. `/sanskrit`) at build time to serve the app under a sub-path.
