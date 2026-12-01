# Skill layers render only in demo mode

The demo shell lets each skill's intensity vary independently, so the templates must hold both the baseline and the skill-changed markup for every discrete change. We render that union only for requests that arrive in demo mode (entered through `/demo`, marked by a cookie); every other request gets the same single-version HTML the app serves without the demo. We chose this over always rendering both versions and hiding one with CSS, because the app must stay real and unchanged for ordinary visitors: no hidden baseline nodes in their DOM, nothing extra for assistive tech to trip over.

## Consequences

- Templates carry demo-mode branches. Anyone removing a branch that "looks dead" outside demo mode breaks the slider for that change.
- Server-side behavior tied to a skill (copy, flash messages, POST logout) reads each skill's intensity from the demo cookie per request and switches at that change's threshold; outside demo mode every skill is treated as 100%.
- Verification compares demo mode at all-0 against the baseline and demo mode at all-100 against a normal request, so drift between the two paths shows up as a screenshot diff.
