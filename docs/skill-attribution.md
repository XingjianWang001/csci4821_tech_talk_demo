# Skill attribution (draft for review)

Every change between the Baseline (`dev@678b518`) and `feat/better-ui` (`42b2083`), assigned to the skill that made it and to the Threshold where it switches on. Layering starts only after this table is reviewed.

Sources: the issue tag on each change (`[colorize]`, `[harden]`…), the `via /impeccable <skill>` line in direct commits on `feat/better-ui`, and the merge that brought each commit in. Docs-only and screenshot commits are left out.

**Kind**
- **cont**: interpolates from 0 to 100% (color, size, spacing, radius).
- **flip @N**: discrete. It switches at intensity N with a transition.
- **behav @N**: server or script behavior. It is visible only when you act (submit, delete, error). It also switches at N.
- **always on**: outside every slider (ADR 0002).

Thresholds inside a skill follow the order an audience should see things appear. The last one is never above 100, so all-100 equals the app.

## Needs your decision

1. **delight has no slider.** Issue #6 `[delight]` really ran, inside `9e9f103`. It added the SVG Shiba mark (header and favicon), the lost Shiba on 404, the sleepy Shiba on the empty list, the paw Admin badge, the warm "posted" acknowledgement, the admin reveal tag and the rise-in motion. The 10 agreed sliders have no delight. Options:
   - (a) add an 11th slider, `delight` (recommended: it ran, and "Real, not staged" applies);
   - (b) fold these items into `bolder`;
   - (c) fold them into `polish`.

   Bolder's hero (B1) displays the Shiba mark, so under (a) the hero shows the mark only once delight is past D-1. Otherwise the hero falls back to an empty slot.
2. **Sidebar removal: distill or layout?** Issue #5 is `[distill + layout]`. Proposed: **distill** owns removing the sidebar (a collapse), and **layout** owns the single column it leaves behind (widths). At layout 100 with distill 0, the sidebar is still there and the content column is narrower.
3. **The lead's "Be the first to answer" invite** (`3519e34`, ticket T7 under the #11 follow-up) had no skill tag. #19 `[clarify]` later made it viewer-aware. Proposed: the invite itself goes to **onboard** (it is an empty-state call to the first answer), and the viewer-aware wording to **clarify**.
4. **Reply's look comes from two skills in the opposite of composition order.** distill (`290ca07`) turned Reply into a quiet text button. colorize (`3625bb6`, later) inked it. With the fixed order colorize → distill, colorize at 100 with distill at 0 gives an ink *filled* Reply button that never existed. Proposed: accept it, since it is a relative change and reads fine. The alternative is to move the ink change to distill.
5. **24-hour session** (`a5d9e13`, #8 harden). The baseline logs you out after about 86 seconds, which would break a live demo at harden 0. Proposed: **always on**, next to the security fixes, and ADR 0002 gets a note.
6. **POST logout.** ADR 0001 lists it as a skill-tied server behavior, and ADR 0002 calls the hardening outside sliders "security". Proposed: keep it on the **harden** slider (the Log Out control changes from a link to a form button). It protects only against prefetch logouts, not against a real attack.

## colorize (#3, `3625bb6`)

| ID | Change | Source | Kind |
|---|---|---|---|
| C1 | Shiba color tokens: cream page, one paper surface, sesame band, black-and-tan ink, red-tan accent. They replace Bootstrap blue, red and grey and the gold headings | `2ec1c97` | cont |
| C2 | Buttons recolored (Edit and Reply no longer blue; primary is red-tan) | `2ec1c97` | cont |
| C3 | Reply in ink, Delete in Warning Red, so only Delete is red in the thread | `3625bb6` | cont |

## typeset (#4 in `9e9f103`, `4daa7f4`, `f202063`)

| ID | Change | Source | Kind |
|---|---|---|---|
| T1 | Young Serif display + Atkinson Hyperlegible Next body replace Arial | `9e9f103` | flip @30 (crossfade) |
| T2 | Type, leading and weight tokens; post measure 70ch → 56ch | `9e9f103`, `4daa7f4` | cont |
| T3 | One date format without seconds ("2026/11/23 09:12:00" → "Nov 23, 2026, 9:12 AM") | `9e9f103` | flip @50 |
| T4 | List hierarchy: ink titles that turn red-tan on hover, bold non-zero counts, smaller previews | `4daa7f4` | cont + flip @70 (bold count) |
| T5 | Current-year dates drop the year ("Nov 23, 9:12 AM") | `f202063` | flip @90 |

## layout (#5 in `9e9f103`, #15, `bb6afa3`, `396c4c0`, #20 page numbers, `6ccdb01`)

| ID | Change | Source | Kind |
|---|---|---|---|
| L1 | One 760px column (440px for login, register and 404), footer pinned to the bottom | `9e9f103` | cont |
| L2 | Whole-row links in the list, aria-current in the header | `9e9f103` | flip @30 |
| L3 | Lead question box: page 1's first row gets a larger title and a fuller preview | `0103f96` | cont |
| L4 | The thread comes before the comment form, plus a "Write a comment" jump link | `bb6afa3` | flip @50 (crossfade) |
| L5 | The question box's Edit and Delete become quiet text at the right of the meta row; the anonymous reveal becomes a pill | `396c4c0` | flip @70 |
| L6 | Page numbers in the list's pagination | `205942f` (#20) | flip @90 |

## distill (#5 sidebar, `290ca07`, `396c4c0`, `f202063`, #18)

| ID | Change | Source | Kind |
|---|---|---|---|
| S1 | Sidebar removed (see decision 2) | `b8c221f`, `9e9f103` | flip @20 (collapse) |
| S2 | Reply becomes a quiet text button and stays in place while its form is open | `290ca07`, `3625bb6` | flip @40 |
| S3 | The reply rule appears once under the heading, only for a reader it limits | `f202063` | flip @55 |
| S4 | Add Comment steps down to secondary while a reply form is open | `396c4c0` | behav @65 |
| S5 | The header shows only the username ("Welcome, demo_viewer!" → "demo_viewer") | `446d0cc`, `2725b27` | flip @80 |
| S6 | No header mark on the home page; the hero Shiba is the only one above the fold | `319c282` | flip @95 |

## clarify (#7, #13, #19, `f202063`)

| ID | Change | Source | Kind |
|---|---|---|---|
| K1 | Brand "Q&A Box Blog" → "Question Box Blog"; footer year from the clock | `013ec94` | flip @15 |
| K2 | One noun: Post → question box ("New Question Box", the list heading), with the noun defined on home | `013ec94` | flip @25 |
| K3 | Plural counts ("1 comments" → "1 comment") | `013ec94` | flip @35 |
| K4 | Anonymity and reply rules under both anonymous checkboxes; the admin reveal is labeled | `608fed6` | flip @45 |
| K5 | Specific error, confirm and success messages that name the object and the next step | `692af58` | behav @55 |
| K6 | Login and register errors under the field instead of a flash; one shared error vocabulary | `31ac1fd`, `7e1164c`, `d6597ba`, `571825f` | behav @65 |
| K7 | Empty thread: a muted "Comments" heading with no numeral | `f202063` | flip @75 |
| K8 | Viewer-aware lead invite ("Log in to be the first to answer", "Waiting for the first answer") | `5e15502` | flip @85 |
| K9 | Phone nav "New" → "New Box" (visible only at phone width) | `816ffda` | flip @95 |

## bolder (`cdc5fac`, #23 `1c80907`)

| ID | Change | Source | Kind |
|---|---|---|---|
| B1 | Home hero: the band continues into a hero with the Shiba mark beside a "Question Boxes" h1 and a one-line lede | `cdc5fac` | flip @20 (collapse in) |
| B2 | The thread heading leads with the count as a red-tan display numeral ("3 comments") | `cdc5fac` | flip @45 |
| B3 | Empty thread: the sleepy Shiba beside "No comments yet. Start the conversation." | `cdc5fac` | flip @60 |
| B4 | The hero h1 grows to display size on two lines (up to 6rem), and the Shiba grows to match | `1c80907` | cont (from 60 to 100) |

## polish (#9 in `9e9f103`, #14, `753020f`, `396c4c0`, `6c6d315`)

| ID | Change | Source | Kind |
|---|---|---|---|
| P1 | Aligned buttons, Reply before a quiet Delete, 40px small buttons, meta lines with dot separators | `9e9f103`, `753020f` | cont |
| P2 | Straight comment dividers, indented reply form, quiet empty line | `575bcf0` | cont |
| P3 | Dismissible flash right below the header; success flashes start with the paw | `9e9f103`, `753020f` | flip @30 |
| P4 | Flash band runs unbroken into the home hero | `6c6d315` | cont |
| P5 | Dated edit marker ("(edited)" → "edited Nov 22, 7:00 AM") | `9e9f103` | flip @50 |
| P6 | Word-boundary excerpts in the list | `9e9f103`, `1861eae` | flip @60 |
| P7 | Delete dialog heading and quote; busy labels "Posting..." / "Deleting..." | `753020f`, `9174ae8` | behav @75 |
| P8 | Skip link; question box textarea at 10 rows | `396c4c0` | flip @90 |

## adapt (#16, `6ccdb01`) — visible under 520px

| ID | Change | Source | Kind |
|---|---|---|---|
| A1 | One-row phone header (mark, username, badge, New, Log Out) | `d79e5e3` | flip @40 |
| A2 | Compact phone hero (smaller mark and lede) | `d79e5e3` | cont |
| A3 | Flash right under the header on every page | `d79e5e3`, `d62eb00` | flip @70 |
| A4 | Lead preview clamped to 4 lines through a container query | `6ccdb01` | flip @90 |

## onboard (#20, decision 3)

| ID | Change | Source | Kind |
|---|---|---|---|
| O1 | "Be the first to answer" invite on an uncommented lead | `3519e34` | flip @40 |
| O2 | Guests see the reply and anonymity rules under the log-in prompt | `0a8d86d` | flip @70 |

## harden (#8, #12, `0789d34`, `1b0a59e`, `f202063`, `396c4c0`) — behavioral, visible when errors trigger

| ID | Change | Source | Kind |
|---|---|---|---|
| H1 | Inline aria-live status lines instead of `alert()`, and a `<dialog>` instead of `confirm()` | `e7c74f5` | behav @20 |
| H2 | Comment feedback appears next to the change, one status at a time; focus moves to a neighbor after a delete | `0789d34` | behav @35 |
| H3 | Blank or spaces-only question boxes, comments and replies are rejected with inline field errors (server and browser) | `1b0a59e`, `f202063` | behav @50 |
| H4 | Drafts survive an expired session (scoped to the account, cleared on explicit logout) | `e7c74f5`, `a0b4034`, `924bfaf`, `420d1e0` | behav @60 |
| H5 | Usernames are trimmed and spaces-only names are rejected; older spaced accounts still sign in | `bac0d82`, `b2c9368`, `d714088`, `bb74333` | behav @70 |
| H6 | First problem field gets focus after a failed submit | `f33c9f3` | behav @75 |
| H7 | Log Out is a POST form; logout flashes "You're logged out" (decision 6) | `bac0d82`, `396c4c0` | flip @85 |
| H8 | Login and register return to the page you came from; out-of-range `?page=` redirects | `a5d9e13` | behav @95 |

## Always on (ADR 0002)

- Client-rendered replies are escaped (`textContent`) (`e7c74f5`)
- `returnTo` must be a same-origin path, so there is no open redirect (`a5d9e13`)
- JSON endpoints answer 401 after the session ends; non-owner edit and delete are refused (`a5d9e13`, `571825f`, `0c9b59a`)
- The session is regenerated on logout (`396c4c0`)
- 24-hour rolling session (decision 5) (`a5d9e13`)

## delight (#6) — no slider yet, see decision 1

| ID | Change | Source | Kind |
|---|---|---|---|
| D1 | Original SVG Shiba mark in the header, and the favicon | `9e9f103` | flip @20 |
| D2 | Paw Admin badge replaces "[Admin]" | `9e9f103` | flip @35 |
| D3 | Lost Shiba on 404; sleepy Shiba on the empty list | `9e9f103` | flip @50 |
| D4 | Admin reveal tag on anonymous items | `9e9f103` | flip @65 |
| D5 | Warm "posted" acknowledgement | `9e9f103` | behav @80 |
| D6 | Rise-in motion (only when the viewer has no reduced-motion preference) | `9e9f103`, `575bcf0` | flip @95 |
