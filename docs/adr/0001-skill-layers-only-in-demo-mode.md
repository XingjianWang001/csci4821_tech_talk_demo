# Skill layers render only in demo mode

The demo shell lets each skill's intensity vary independently, so the templates must hold both the baseline and the skill-changed markup for every discrete change. We render that union only for requests that arrive in demo mode (entered through `/demo`, marked by a cookie); every other request gets the same single-version HTML the app serves without the demo. We chose this over always rendering both versions and hiding one with CSS, because the app must stay real and unchanged for ordinary visitors: no hidden baseline nodes in their DOM, nothing extra for assistive tech to trip over.

## Consequences

- The union markup lives in its own templates, `views/demo/`, and its stylesheet is generated (`demo/css.js` gates the baseline's and the app's rules on their skill items). The app's own templates and stylesheet carry no demo branches, so a change to them must be mirrored in `views/demo/`; `npm run demo:verify` catches a page that drifts. (Amended 2026-11-30: the first draft put the branches in the app's templates.)
- Server routes and `resources/js/main.js` do carry checks for behavior that a skill changed (`demo.on(req, id)`, `skill(id)`). Outside demo mode they are always true. Anyone removing a check that "looks dead" breaks the slider for that change.
- Server-side behavior tied to a skill (copy, flash messages, POST logout) reads each skill's intensity from the demo cookie per request and switches at that change's threshold; outside demo mode every skill is treated as 100%.
- Verification compares demo mode at all-0 against the baseline and demo mode at all-100 against a normal request, so drift between the two paths shows up as a screenshot diff.
