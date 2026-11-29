// Words the server templates and main.js both write about question boxes,
// comments and replies. server.js requires this file (and hands it to the
// views as locals); the browser loads it before main.js, so a comment added
// in the browser is named and counted exactly like a server-rendered one.
(function (root) {
    // The name shown for an item's author: "Anonymous" hides it.
    function authorName(item) {
        return item.is_anonymous ? 'Anonymous' : item.username;
    }

    // Author plus the visible time, for accessible names ("Reply to comment
    // by demo_viewer, Nov 26, 10:37 AM"), so two comments by the same person
    // stay distinct. `timeLabel` is the formatted date the item shows.
    function byline(item, timeLabel) {
        const name = authorName(item);
        return timeLabel ? `${name}, ${timeLabel}` : name;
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
    // "comment by demo_viewer, Nov 26, 10:37 AM: “Great point about…”".
    // The excerpt keeps two items by the same person in the same minute
    // distinct. `kind` is "comment" or "reply".
    function actionTarget(kind, item, timeLabel) {
        return `${kind} by ${byline(item, timeLabel)}: “${excerpt(item.content, 40)}”`;
    }

    // "comment" or "comments" after a count.
    function commentWord(count) {
        return count === 1 ? 'comment' : 'comments';
    }

    const api = {authorName, byline, excerpt, actionTarget, commentWord};
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.ThreadText = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
