// Which skill item owns each CSS declaration in demo mode.
//
// demo/css.js gates every declaration of the baseline stylesheet behind
// html:not(.on-<ID>) and every declaration of the app's stylesheet behind
// html.on-<ID>, where <ID> is the owner this file picks. With every item off
// only the baseline rules apply; with every item on only the app's rules
// apply. Everything in between mixes the two, one item at a time.
//
// Two principles:
// - A component that exists on both sides (a button, the post meta) is
//   split by property: colors belong to colorize, type to typeset, boxes to
//   layout, borders and corners to polish.
// - A component that only one side has (the hero, the page numbers, the
//   paw badge) belongs wholesale to the item that added or removed it, so
//   it appears fully styled at that item's threshold.
// For one element, both sheets must pick the same owner for a property, or
// a mixed state can drop or double it.

// [selector pattern, property pattern or null for all, owner]. First match
// wins, so specific rules come first. Patterns test one selector of a list.
const RULES = [
    // ---- always on: things that only make the union markup behave ----
    [ /^\[hidden\]$/, null, '*' ],
    [ /\.visually-hidden/, null, '*' ],
    [ /\.lead-invite/, null, 'O1' ],
    [ /\.thread-help/, null, 'O2' ],

    // ---- bolder ----
    [ /\.home-hero-mark/, /^(width|height)$/, 'B4' ],
    [ /\.home-hero h1/, /^(font-size|line-height|letter-spacing|text-wrap)$/, 'B4' ],
    [ /\.home-hero-inner/, /^(--hero-title|gap|padding)$/, 'B4' ],
    [ /\.home-hero/, null, 'B1' ],
    [ /#comments-heading\.is-empty/, null, 'K7' ],
    [ /\.post-card--lead \.count-numeral/, null, 'L3' ],
    [ /^\.count-numeral$/, null, 'B2' ],
    [ /^#comments-heading$/, null, 'B2' ],
    [ /\.no-comments/, null, 'B3' ],

    // ---- delight ----
    [ /\.admin-badge/, null, 'D2' ],
    [ /\.shiba-|\.paw\b/, null, 'D1' ],
    [ /\.empty-state|\.error-code|\.error-mark/, null, 'D3' ],
    [ /\.real-user/, null, 'L5' ],
    [ /\.is-new/, null, 'D5' ],

    // ---- polish ----
    [ /\.skip-link|^main:focus$/, null, 'P8' ],
    [ /\.flash-region--band/, null, 'P4' ],
    [ /\.flash-region|\.message-dismiss|\.message-paw|\.message-text|\.message--narrow/, null, 'P3' ],
    [ /^\.message/, null, 'P3' ],
    [ /^\.updated$/, null, 'P5' ],
    [ /\.post-meta-items > \*::before/, null, 'P1' ],
    [ /^\.btn:active$|^\.page-btn:active$|\.btn:disabled/, null, 'P7' ],

    // ---- layout ----
    [ /\.page-numbers|\.page-number|\.page-gap/, null, 'L6' ],
    [ /^\.page-info$/, null, 'L6' ],
    [ /\.comments-header|\.comments-jump|#leave-comment/, null, 'L4' ],
    [ /\.post-card--lead/, null, 'L3' ],
    // Layout turned the boxed cards into rows with hairlines between them.
    [ /^\.post-card$/, /^border/, 'L1' ],
    [ /\.post-list > li/, null, 'L1' ],
    [ /\.post-title a::after|\.post-card:has|\.post-card:hover|\.post-title a:focus-visible|\.nav-link\[aria-current/, null, 'L2' ],
    [ /^\.read-more/, null, 'L2' ],
    [ /\.post-header-row|\.post-actions/, null, 'L5' ],
    [ /^\.btn-edit|^\.btn-delete(:hover)?$/, null, 'L5' ],

    // ---- distill ----
    [ /^\.sidebar|^\.nav-menu/, null, 'S1' ],
    [ /\.reply-rule/, null, 'S3' ],
    [ /\.is-replying/, null, 'S4' ],
    [ /\.nav-user|\.welcome-name/, null, 'S5' ],

    // ---- clarify ----
    [ /\.anon-field|\.field-hint/, null, 'K4' ],
    [ /\.field-error|\.has-error/, null, 'K6' ],
    [ /\.form-intro/, null, 'K2' ],

    // ---- harden ----
    [ /\.form-status|#confirm-dialog|\.dialog-actions/, null, 'H1' ],
    [ /\.is-removed|\.comment-status/, null, 'H2' ],
    [ /\.nav-logout|^button\.nav-link$/, null, 'H7' ],

    // ---- colorize vs distill on the thread actions ----
    [ /btn-reply|btn-delete-comment|btn-delete-reply/, /color|^background/, 'C3' ],
    [ /btn-reply|btn-delete-comment|btn-delete-reply|btn-cancel-reply/, null, 'S2' ],
];

const COLOR = /^(color|background|background-color|background-image|border-color|border-(top|right|bottom|left)-color|outline-color|fill|stroke|caret-color|accent-color|text-decoration-color|opacity)$/;
const FAMILY = /^font-family$/;
const TYPE = /^(font|font-size|line-height|font-weight|letter-spacing|font-style|text-wrap|text-transform|font-variant-numeric|overflow-wrap|text-align|white-space)$/;
const BORDER = /^(border|border-(top|right|bottom|left)|border-width|border-style|border-(top|right|bottom|left)-(width|style)|border-radius|border-(top|bottom)-(left|right)-radius|box-shadow)$/;
const THREAD = /\.comment|\.reply|\.replies-list|\.comments-section|\.comment-form|\.login-prompt|\.post-header|\.post-list|\.post-card/;
const MOTION = /^(animation|animation-.*)$/;

// Owner of one declaration. `ctx` is the list of enclosing at-rule preludes.
function owner(selector, prop, ctx) {
    if (ctx.some((c) => c.startsWith('@container'))) {
        if (/hero/.test(selector)) return 'A2';
        if (/post-card--lead|post-preview/.test(selector)) return 'A4';
        return 'A1';
    }
    if (ctx.some((c) => /prefers-reduced-motion/.test(c))) {
        return /\.message|\.is-new|\.error-mark|\.paw/.test(selector) ? 'D6' : 'P1';
    }
    for (const [ sel, p, id ] of RULES) {
        if (sel.test(selector) && (!p || p.test(prop))) return id;
    }
    if (COLOR.test(prop)) return 'C1';
    if (FAMILY.test(prop)) return 'T1';
    if (TYPE.test(prop)) return 'T2';
    if (BORDER.test(prop)) return THREAD.test(selector) ? 'P2' : 'P1';
    if (MOTION.test(prop)) return 'D6';
    if (/^(text-decoration.*|text-underline-offset|cursor|outline.*|transition.*|transform.*|-webkit-.*|line-clamp|content|clip-path|resize|isolation|scroll-margin-top|visibility)$/.test(prop)) {
        return 'P1';
    }
    return 'L1';
}

module.exports = {owner};
