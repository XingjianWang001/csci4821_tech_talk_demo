// Words the server templates and main.js both write about question boxes,
// comments and replies. server.js requires this file (and hands it to the
// views as locals); the browser loads it before main.js, so a comment added
// in the browser is named and counted exactly like a server-rendered one.
(function (root) {
    // The name shown for an item's author: "Anonymous" hides it.
    function authorName(item) {
        return item.is_anonymous ? 'Anonymous' : item.username;
    }

    // The start of a text on one line: whitespace collapsed and, when longer
    // than `limit` characters, cut at the last word boundary and ended with
    // "…" (trailing punctuation and dashes dropped first). A single huge word
    // has no boundary to cut on, so it is cut mid-word. List previews use
    // 200 (400 for the lead); the delete dialog quotes 60.
    function excerpt(text, limit) {
        const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
        if (flat.length <= limit) return flat;
        const cut = flat.slice(0, limit);
        const lastSpace = cut.lastIndexOf(' ');
        const end = lastSpace > limit / 2 ? lastSpace : limit;
        return cut.slice(0, end).replace(/[\s.,;:!?-]+$/, '') + '…';
    }

    // What a Reply or Delete button acts on, for its accessible name:
    // "comment #12 by demo_viewer, Nov 26, 10:37 AM". The id keeps every name
    // unique and stable, even for two identical items by one person in the
    // same minute; the button is described by the item's text (textId).
    // `kind` is "comment" or "reply"; `created_label` is the visible time,
    // which the server formats for the views and the JSON APIs alike.
    function actionTarget(kind, item) {
        const time = item.created_label ? `, ${item.created_label}` : '';
        return `${kind} #${item.id} by ${authorName(item)}${time}`;
    }

    // The id of the element holding an item's text, for aria-describedby.
    function textId(kind, item) {
        return `${kind}-text-${item.id}`;
    }

    // "comment" or "comments" after a count.
    function commentWord(count) {
        return count === 1 ? 'comment' : 'comments';
    }

    const api = {authorName, excerpt, actionTarget, textId, commentWord};
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.ThreadText = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
