# Temple Stories

A mobile-first web app for temples in Andhra Pradesh. A visitor scans the QR code at a
temple and the temple's page opens in the phone browser. There is no login and nothing to
install. The page shows the temple's name, 10 short facts and an animated YouTube video
about the temple. At 30 seconds the video pauses once and a pop-up shows **all the
feedback questions together** about the visitor's temple visit (darshan, cleanliness,
staff, wait time, overcharging and so on). The answers are collected in the admin reports.

- **Visitor page:** `/t/<slug>`, for example `/t/tirupati`
- **Admin panel:** `/admin`. Temples, feedback questions, logos, QR codes and feedback reports.
- **Languages:** English and Telugu, with a switch on every page.

Built with Next.js 15 (App Router), TypeScript, Tailwind CSS, PostgreSQL and Prisma.

---

## 1. Quick start (local computer)

You need **Node.js 20.9 or newer** and **PostgreSQL 14 or newer**.

```bash
npm install
cp .env.example .env          # then edit .env (see below)
npm run db:setup              # creates the tables, loads the 10 temples, creates the first admin
npm run dev                   # http://localhost:3000
```

Open http://localhost:3000/t/tirupati to see a visitor page, and http://localhost:3000/admin
to sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

### The database must use UTF-8

Telugu text needs a UTF-8 database. On Windows, PostgreSQL may default to WIN1252. In that
case loading the temples fails with *"character ... has no equivalent in encoding WIN1252"*.
Create the database like this:

```sql
CREATE USER temple WITH PASSWORD 'choose-a-password';
CREATE DATABASE temple_stories OWNER temple ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0;
```

### Environment variables (`.env`)

| Variable | What it is |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string the app uses, e.g. `postgresql://temple:pw@localhost:5432/temple_stories?schema=public`. On Neon, use the **pooled** string. |
| `DIRECT_URL` | Connection string for migrations. For a local database it is the same as `DATABASE_URL`; on Neon, use the **direct** (non-pooled) string. |
| `PUBLIC_BASE_URL` | The public **https** address of the site, with no trailing slash. It is placed inside every QR code. |
| `ADMIN_JWT_SECRET` | A random secret of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin, created by `npm run db:seed` only if no admin exists yet. Use a password of 10 or more characters. |

### Useful commands

| Command | What it does |
|---|---|
| `npm run db:migrate` | Apply database migrations (safe to run on every deploy) |
| `npm run db:seed` | Add any of the 10 temples that are missing. Never overwrites admin edits. |
| `npm run db:seed -- --reset` | Restore the 10 temples' original content (removes edits to those temples) |
| `npm run admin:create -- email@x.org "password" [ADMIN\|EDITOR]` | Add an admin or reset an admin's password |
| `npm run check:videos` | Check that all 10 YouTube videos exist and allow embedding (needs internet) |
| `npm test` | Unit tests |
| `npm run build && npm run test:e2e` | Browser tests (see section 6) |

---

## 2. Deployment (HTTPS)

The app is a standard Next.js server. Any host that runs Node.js and provides HTTPS works.

1. Create a PostgreSQL database with UTF-8 encoding: a managed service (Neon, Supabase,
   AWS RDS, Azure, DigitalOcean) or your own server.
2. Set the four environment variables above on the host. `PUBLIC_BASE_URL` must be the
   final `https://` address.
3. Build and migrate:
   ```bash
   npm ci
   npm run build
   npm run db:migrate
   npm run db:seed          # first deploy only
   ```
4. Start: `npm start` (listens on port 3000; set `PORT` to change it).
5. Put the app behind HTTPS. This happens automatically on Vercel, Render, Railway or Fly.io.
   On your own server, use a reverse proxy such as Caddy or nginx with Let's Encrypt.
   The app sends an HSTS header, so serve it **only** over HTTPS.

**Neon (PostgreSQL):** in the Neon console open your project, click **Connect**, choose the
`neondb` database, and copy two connection strings. Do **not** use the REST "Data API" address;
this app does not use it.

- **Connection pooling ON** (the host contains `-pooler`): put it in `DATABASE_URL`
- **Connection pooling OFF**: put it in `DIRECT_URL`

Both look like `postgresql://neondb_owner:PASSWORD@ep-...-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require`.
Neon databases are UTF-8, so Telugu works without any extra setup. Then run
`npm run db:setup` once from your computer to create the tables and load the 10 temples.

**Vercel:** import the repository, add the environment variables, and set the build command
to `npm run build && npm run db:migrate`. Logos are stored in the database, so no file
storage is needed.

**Single server (Ubuntu) example with Caddy:**

```
temples.example.org {
    reverse_proxy localhost:3000
}
```

Run the app with a process manager, e.g. `pm2 start npm --name temple-stories -- start`.

**Health check:** `GET /api/health` returns `{"ok":true}` when the app can reach the database.

**Rate limits:** login and visitor APIs are rate-limited in memory, per server instance.
If you run many instances, also add limits at your proxy or CDN.

---

## 3. How the video and questions work

The core logic is in two plain TypeScript classes. Neither depends on React or the browser,
so both are unit-tested.

- [lib/feedback-engine.ts](lib/feedback-engine.ts) decides when the feedback form is due.
- [components/visitor/FeedbackModal.tsx](components/visitor/FeedbackModal.tsx) is the pop-up; [lib/answer-rules.ts](lib/answer-rules.ts) holds the answer rules shared by the browser and the server.
- [lib/player-controller.ts](lib/player-controller.ts) enforces the rules on the YouTube player.
- [components/visitor/TemplePage.tsx](components/visitor/TemplePage.tsx) connects them to the page.

| Rule | How it is done |
|---|---|
| YouTube player settings | IFrame Player API with `controls=0, disablekb=1, fs=0, playsinline=1, rel=0`. YouTube's own branding is not hidden. |
| Feedback once, at 30 s of **video** time | Every 200 ms the app reads `getCurrentTime()`. It never uses a wall clock, so buffering, pauses and adverts do not count. The time can be set per temple ("Ask feedback at"). All questions appear together in one scrollable pop-up with a single **Submit** button; after submitting, the video never stops again. |
| Video and audio stop when a question opens | `pauseVideo()` plus `mute()` as a second safety net. Play and Continue unmute. |
| No skipping the video | The pop-up has no close button. Escape does nothing. The phone's Back button is caught with a history entry. Play, Back 10 s and the progress bar are disabled. |
| Playback started "by any other means" | Any `PLAYING` or `BUFFERING` state while a question is open, the page is hidden, or the visitor has not pressed Play is paused at once. This is checked both on state events and on every 200 ms tick. |
| Jumping ahead | The 30 s stop stays "due" until the form is submitted. A jump from 10 s to 90 s seeks back to 30 s and opens the form. |
| Answer types | Chosen per question by the admin: **one option**, **one or more options** (an option such as "No" can be marked "only on its own"), **1–5 stars**, **5 smileys**, or a **comment** (typed, or a voice note of up to 60 s). |
| Required and optional | Required questions are marked *. Pressing **Submit** with one unanswered marks it in red and scrolls to it; the video stays stopped. Optional questions left empty are saved as "skipped". The server checks this again. |
| Short videos | If the video is too short for the stop (it is never placed in the last 3 s), the form is shown when the video ends, then a thank-you. |
| Nothing covers the player | The question is a pop-up in the centre of the screen. YouTube does not allow anything to be drawn over its player, so while the pop-up is open the video is **hidden** (it is already paused), not covered. It reappears when the question is answered. The player is resized to fit its 16:9 box whenever the screen turns or the window changes size. |
| Autoplay | The video tries to play with sound on load. If the browser refuses, or forces it muted, it is paused and a large **Tap to play** button appears. It never autoplays muted. |
| No background play | It pauses on `visibilitychange` (switching tab or app, locking the phone), `pagehide` and `freeze`. On return it stays paused until Play is pressed, and an open question stays open. |
| No picture-in-picture | The `Permissions-Policy: picture-in-picture=()` header, plus `picture-in-picture 'none'` on the iframe. There is no fullscreen either. |
| End | "Thank you for your feedback!" and **Watch again**. Answered questions are not asked again. |

### Errors

- **Video removed or embedding disabled:** a friendly message and a **Watch on YouTube** link. The rest of the page still works.
- **The YouTube script fails to load:** a message with **Retry**.
- **Slow or lost internet:** an offline banner, or a "connection is slow" notice after 8 s of buffering, each with **Retry**. Progress (answered questions and video position) is saved in the browser for 12 hours. Answers (and voice notes) that could not be uploaded are queued and retried. A visit has at most one answer per question, so a retry is never counted twice.
- **Unknown temple link:** the list of all temples.

---

## 4. Admin panel

Sign in at `/admin/login`. Every `/admin` page and `/api/admin` route is protected twice:

1. by `middleware.ts`, which checks the signed session cookie;
2. inside each handler, which re-checks the admin in the database.

Session cookie: httpOnly, `SameSite=Strict`, 8 hours. Changes are also checked for a
same-origin request. Passwords are hashed with bcrypt, and login is rate-limited. All input
is validated on the server with zod ([lib/validation.ts](lib/validation.ts)).

- **Temples:** add, edit, hide or show, and preview (the preview is not counted in reports).
  You can edit the English and Telugu names, the 10 lines in each language, the YouTube link
  (any form of link; the video ID is extracted) and **Ask feedback at** (default 30 s of video).
- **Test video:** checks with YouTube that the video exists and can be embedded. You are
  also warned when you save a video that cannot be embedded.
- **Review:** all starting content is marked **Needs review**. Only an `ADMIN` (not an
  `EDITOR`) can approve it. Until then, visitors see a small "awaiting review" note.
- **Logo:** placeholder icons are original drawings. Upload the official logo (PNG, JPEG or
  WebP, up to 300 KB) only once the temple has given permission. The file type is checked
  from the file's contents, not its name.
- **Questions:** add, edit, delete, reorder (↑ ↓); choose the answer type, whether it is required, the options (2–8, English and Telugu) and which options must stand alone; Every temple starts with the 10 standard questions from [prisma/data/feedback-questions.ts](prisma/data/feedback-questions.ts).
- **QR code:** download PNG, SVG, or an **A5 print-ready PDF** with the temple name and
  "Scan to see the temple's story". The QR code points to `PUBLIC_BASE_URL/t/<slug>`.
  The PDF prints the name in English only, because the PDF library cannot shape Telugu
  script correctly.
- **Reports:** for each temple: scans (page visits), videos started and finished, feedback
  responses, average stars, average smileys and number of comments, with a date range and
  **Export summary CSV**. Click a temple for every question's results (bars with counts and
  percentages), the latest comments, voice notes to play, and **Export all responses (CSV)**
  with one row per visit.

---

## 5. Database

Defined in [prisma/schema.prisma](prisma/schema.prisma). The migration is in `prisma/migrations/`.

| Table | Columns |
|---|---|
| `temples` | id, slug, name_en, name_te, logo_url, lines_en, lines_te, video_id, interval_seconds, status, *review_status, sort_order, timestamps* |
| `questions` | id, temple_id, type (`SINGLE` / `MULTI` / `STARS` / `SMILEYS` / `TEXT`), required, text_en, text_te, options_en, options_te, exclusive_options, video_time, sort_order |
| `sessions` | id, temple_id, started_at, finished_at, language, *video_started_at* |
| `answers` | id, session_id, question_id, skipped, choices, rating, text_value, voice_note_id, answered_at. One row per visit and question. |
| `voice_notes` | id, session_id, mime, data, created_at. Audio is checked from its first bytes (WebM, Ogg, MP4, WAV), at most 1.5 MB and 3 per visit. Only admins can play them. |
| `admins` | id, email, password_hash, role (`ADMIN` / `EDITOR`) |
| `assets` | uploaded logos, so no file storage is needed |

Columns in *italics* were added to the requested design for the features above.

**Privacy:** no names, phone numbers, locations or IP addresses are stored. Visitors are
identified only by a random session ID. Comments and voice notes are whatever the visitor
chooses to say; the pop-up asks them not to give their name or phone number. The microphone
is used only when the visitor presses **Record**, and the browser asks for permission first.

### Temple content

The 10 temples are in [prisma/data/temples.ts](prisma/data/temples.ts). Each has 10 lines and
12 questions in English and Telugu. The rules followed:

- Every answer can be found in the temple's 10 lines.
- Legends begin with "According to tradition" ("సంప్రదాయం ప్రకారం").
- No dates or kings are invented. The only numbers are those from the brief and well-known
  ones such as the twelve Jyotirlingas.

**All content, including the Telugu translations, must be reviewed by the temple
authorities before it is approved.**

---

## 6. Tests

### Unit tests: `npm test`

These run the engine and controller against a fake player, covering every rule in section 3.
They also check the YouTube link parser and the validation, and confirm that all 10 temples
have 10 lines in each language, at least 12 valid questions, the correct video IDs, and
legends phrased the same way in both languages, and that the 10 standard feedback questions are valid.

### Browser tests: `npm run build && npm run test:e2e`

These run in Playwright on three emulated devices: an **Android phone** (Chromium, Pixel 7),
an **iPhone** (WebKit, Safari's engine, iPhone 13) and **desktop Chrome**. The test server
([scripts/e2e-server.ts](scripts/e2e-server.ts)) starts a throwaway PostgreSQL with no
installation needed, loads the 10 temples and starts the app. To use your own test database
instead, set `E2E_DATABASE_URL`. Install the browsers once with
`npx playwright install chromium webkit`.

YouTube is replaced by a fake IFrame API ([tests/e2e/fake-youtube.js](tests/e2e/fake-youtube.js))
and a controllable clock. This makes the tests fast and repeatable, and lets them check
whether sound is actually playing.

| Required test | Where |
|---|---|
| The feedback form opens once at 30 s and the sound stops | `video-rules.spec.ts`, "all feedback questions open together at 30 seconds" |
| The video cannot continue without an answer | "the video cannot continue without an answer" (Escape, Back button, forced playback, disabled controls; required questions cannot be skipped, optional ones can) |
| Jumping ahead cannot skip a question | "jumping ahead cannot skip a question" (also: going back does not repeat; progress survives a reload) |
| Changing app or locking the phone stops the sound | "changing app or locking the phone stops the sound" (visibilitychange, pagehide, freeze, playing-while-hidden) |
| All 10 links open the correct temple and video | "all 10 links open the correct temple and video" (plus: an unknown link shows the list) |
| The question never covers the YouTube player | "the question is a centred pop-up and the video is hidden, never covered" (portrait and rotated; also checks the player fills its box after a resize) |
| Feedback is saved | "questions not reached are asked after the video…" (remaining questions, thank-you, answers appear in the responses CSV) |

`admin.spec.ts` checks that admin routes are protected and tests login, validation, QR
downloads (PNG, SVG, PDF) and the CSV export.

### Check on real phones before launch

Automated browsers simulate switching apps and locking the screen; they cannot do it for
real. Before printing QR codes, test on a real **Android phone in Chrome** and a real
**iPhone in Safari**, using the deployed https site:

1. Scan the QR code. The right temple opens. The video starts, or "Tap to play" appears.
2. Let it reach 30 s. The video and sound stop, the video is hidden, and the feedback form appears in the middle of the screen.
3. Try the phone's Back button and tapping the video. Neither continues the video.
4. While it is playing, switch to another app, then lock the phone. The sound stops at once,
   and after returning the video stays paused until you press Play.
5. Turn on airplane mode, submit the feedback form, then turn it off. The answer is saved, with no
   lasting error banner.

---

## 7. Notes for the temple team

- The Tirupati video's YouTube title is *"A poor devotee's Tirumala pilgrimage – Part 3"*.
  Please confirm it is the intended video. If not, change the link in the admin panel.
- If a YouTube owner later disables embedding or removes a video, visitors see a "Watch on
  YouTube" link. Run `npm run check:videos` from time to time, or use **Test video** in the
  admin panel.
- If a temple's link name (slug) changes, its printed QR codes stop working and show the
  temple list instead. Reprint them.
