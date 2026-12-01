# Security fixes stay on at every intensity

The baseline (`dev@678b518`) renders client-side replies without escaping, and later commits fixed that alongside session and permission hardening. Those fixes belong to no skill slider and stay on even when every intensity is 0, so "all-0 equals the baseline" holds visually but not behaviorally. We accepted that gap because a slider that reintroduces an XSS hole into the running app is worse than a baseline that is slightly safer than the original; the harden slider covers only the user-visible hardening (inline error recovery, busy states, error copy).

The 24-hour rolling session (`a5d9e13`) is kept on for the same reason. The baseline session expires after about 86 seconds, which would log the presenter out in the middle of a talk at harden 0.
