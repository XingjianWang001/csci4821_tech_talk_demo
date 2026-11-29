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

    // The start of an item's text on one line, cut at a word and ended with
    // "…" when longer than EXCERPT_LENGTH characters.
    const EXCERPT_LENGTH = 40;
    function excerpt(content) {
        const text = String(content || '').replace(/\s+/g, ' ').trim();
        if (text.length <= EXCERPT_LENGTH) return text;
        const cut = text.slice(0, EXCERPT_LENGTH);
        const space = cut.lastIndexOf(' ');
        const words = space > EXCERPT_LENGTH / 2 ? cut.slice(0, space) : cut;
        return `${words.replace(/[\s,.;:!?]+$/, '')}…`;
    }

    // What a Reply or Delete button acts on, for its accessible name:
    // "comment by demo_viewer, Nov 26, 10:37 AM: “Great point about…”".
    // The excerpt keeps two items by the same person in the same minute
    // distinct. `kind` is "comment" or "reply".
    function actionTarget(kind, item, timeLabel) {
        return `${kind} by ${byline(item, timeLabel)}: “${excerpt(item.content)}”`;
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
