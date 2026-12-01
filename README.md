# Q&A Box Blog Platform

A simple blog platform for creating posts and comments.

## Setup

Requires Node.js 22.13 or newer (uses the built-in `node:sqlite` module). No external database is needed.

1. Install dependencies:
```
npm install
```

2. Start server:
```
npm start
```
On first run, a local SQLite file `data.db` is created and initialized from `schema.sql`.

3. Open browser to http://localhost:4131

To reset all data, stop the server and delete `data.db`. Optional environment variables: `PORT` (default `4131`) and `DB_PATH` (default `./data.db`).

### Demo data and screenshots

`npm run seed:demo` rebuilds `demo.db` with fixed demo data: five accounts (`shiba_admin` is the admin, `demo_viewer` a regular reader), 13 question boxes, comments and a reply. Every account's password is `shiba-demo`. Serve it with `DB_PATH=demo.db npm start`. It never touches `data.db`.

`npm run shots -- --out docs/screenshots/after` shoots the 11 pages in `docs/screenshots` against that data (1440 px wide at 2x, full page). Add `--ref 678b518` to shoot the baseline instead; it runs from a temporary git worktree. Run `npx playwright install chromium` once first.

### Skill slider demo

`/demo` shows the running app in a frame beside one 0-100% slider per design skill (colorize, typeset, layout, distill, clarify, bolder, polish, delight, adapt, onboard, harden). At 0 the app looks like the baseline (`678b518`); at 100 it is the app as it is now. Each skill's changes and their thresholds are listed in `docs/skill-attribution.md`.

```
npm run seed:demo
DB_PATH=demo.db npm start
```

In PowerShell the second line is `$env:DB_PATH = 'demo.db'; npm start`. Then open http://localhost:4131/demo. The slider state is in the URL (`?s=...`), so a link reopens the same mix. "Exit demo" (`/demo/exit`) returns this browser to the plain app. `npm run demo:verify` checks both ends against the screenshots in `docs/screenshots`.

## Testing

1. Register a new account at /register
2. Create a post using "New Post" button
3. View your post and add comments
4. Test admin features by visiting /make-me-admin-please
5. As admin, you can edit and delete any post or comment

## Features

C-Grade: Create, edit, delete blog posts with pagination

B-Grade: AJAX comments and browsing with pagination

A-Grade: User authentication, admin system, bcrypt password hashing

## URLs

- Home: http://localhost:4131/
- Register: http://localhost:4131/register
- Login: http://localhost:4131/login
- Admin access: http://localhost:4131/make-me-admin-please
