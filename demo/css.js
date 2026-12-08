// Builds the demo-mode stylesheet from the baseline stylesheet, the app's own
// stylesheet and the hand-written union rules, gating every declaration on
// the item that owns it (demo/owners.js). Served at /demo/app.css.
const fs = require('fs');
const path = require('path');
const {owner} = require('./owners');
const {ITEMS} = require('./skills');

const root = path.join(__dirname, '..');
const SOURCES = {
    base : path.join(__dirname, 'baseline', 'main.css'),
    app : path.join(root, 'resources', 'css', 'main.css'),
    union : path.join(__dirname, 'union.css'),
    morph : path.join(__dirname, 'morph.css'),
};

// A flat CSS parser: enough for these stylesheets (no nesting, no braces
// inside strings). Returns rules {ctx, selectors, decls} and raw blocks
// (:root, @keyframes) in source order.
function parse(css) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    const ctx = [];
    let i = 0;
    while (i < css.length) {
        const open = css.indexOf('{', i);
        const close = css.indexOf('}', i);
        if (close !== -1 && (open === -1 || close < open)) {
            ctx.pop();
            i = close + 1;
            continue;
        }
        if (open === -1) break;
        const prelude = css.slice(i, open).trim();
        if (/^@(media|container|supports)/.test(prelude)) {
            ctx.push(prelude.replace(/\s+/g, ' '));
            i = open + 1;
            continue;
        }
        if (/^@keyframes/.test(prelude)) {
            // Copy the whole block, nested braces included.
            let depth = 1;
            let j = open + 1;
            while (depth && j < css.length) {
                if (css[j] === '{') depth++;
                if (css[j] === '}') depth--;
                j++;
            }
            out.push({raw : css.slice(i, j).trim(), ctx : [ ...ctx ]});
            i = j;
            continue;
        }
        const end = css.indexOf('}', open);
        const body = css.slice(open + 1, end);
        if (prelude === ':root') {
            out.push({raw : `:root {${body}}`, ctx : [ ...ctx ]});
        } else {
            out.push({
                ctx : [ ...ctx ],
                selectors : splitList(prelude),
                decls : splitDecls(body),
            });
        }
        i = end + 1;
    }
    return out;
}

function splitList(prelude) {
    const parts = [];
    let depth = 0;
    let cur = '';
    for (const ch of prelude) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ',' && depth === 0) {
            parts.push(cur.trim().replace(/\s+/g, ' '));
            cur = '';
        } else {
            cur += ch;
        }
    }
    if (cur.trim()) parts.push(cur.trim().replace(/\s+/g, ' '));
    return parts;
}

function splitDecls(body) {
    const decls = [];
    let depth = 0;
    let cur = '';
    for (const ch of body) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ';' && depth === 0) {
            push(cur);
            cur = '';
        } else {
            cur += ch;
        }
    }
    push(cur);
    return decls;

    function push(text) {
        const at = text.indexOf(':');
        if (at === -1) return;
        decls.push({prop : text.slice(0, at).trim(), value : text.slice(at + 1).trim()});
    }
}

// Prefix one selector with the gate. Every gated rule gains the same
// specificity (one class, one type), so the sheet's own order of precedence
// holds. Ungated rules ('' gate) still get the `html` type so they keep
// their place among the rest.
function gated(selector, gate) {
    if (/^html\b/.test(selector)) return selector.replace(/^html/, `html${gate}`);
    if (/^:root\b/.test(selector)) return selector.replace(/^:root/, `html${gate}`);
    return `html${gate} ${selector}`;
}

function wrap(ctx, text) {
    return ctx.reduceRight((inner, prelude) => `${prelude} {\n${inner}\n}`, text);
}

// One sheet's rules, every declaration gated. `side` is 'base' (on while the
// owner is off) or 'app' (on while the owner is on).
function gateSheet(css, side, unowned) {
    const lines = [];
    for (const node of parse(css)) {
        if (node.raw) {
            lines.push(wrap(node.ctx, node.raw));
            continue;
        }
        for (const selector of node.selectors) {
            // Group declarations by owner, keeping their order.
            const groups = new Map();
            for (const d of node.decls) {
                const id = owner(selector, d.prop, node.ctx);
                if (id !== '*' && !ITEMS[id]) unowned.add(`${id} ← ${selector} { ${d.prop} }`);
                if (!groups.has(id)) groups.set(id, []);
                groups.get(id).push(`${d.prop}: ${d.value};`);
            }
            for (const [ id, decls ] of groups) {
                const gate = id === '*' ? '' : side === 'base' ? `:not(.on-${id})` : `.on-${id}`;
                lines.push(wrap(node.ctx, `${gated(selector, gate)} { ${decls.join(' ')} }`));
            }
        }
    }
    return lines.join('\n');
}

// Markup that only one side has carries data-show / data-hide with item ids:
// data-show="K1" renders only once K1 is on, data-hide="K1" only until then.
// Several ids mean all of them must agree. data-ghost="D1" keeps the
// element's space but leaves it invisible until D1 is on.
function swapRules() {
    const ids = Object.keys(ITEMS);
    return ids.map((id) => [
        `html:not(.on-${id}) [data-show~="${id}"] { display: none !important; }`,
        `html.on-${id} [data-hide~="${id}"] { display: none !important; }`,
        `html:not(.on-${id}) [data-ghost~="${id}"] { visibility: hidden !important; }`,
    ].join('\n')).join('\n');
}

let cache = null;

function build() {
    const stamp = Object.values(SOURCES).map((f) => fs.statSync(f).mtimeMs).join();
    if (cache && cache.stamp === stamp) return cache.css;
    const unowned = new Set();
    const css = [
        '/* Generated by demo/css.js for demo mode. Do not edit. */',
        '/* ---- baseline (dev@678b518), on while each owner is off ---- */',
        gateSheet(fs.readFileSync(SOURCES.base, 'utf8'), 'base', unowned),
        '/* ---- the app, on while each owner is on ---- */',
        gateSheet(fs.readFileSync(SOURCES.app, 'utf8'), 'app', unowned),
        '/* ---- union markup ---- */',
        swapRules(),
        fs.readFileSync(SOURCES.union, 'utf8'),
        fs.readFileSync(SOURCES.morph, 'utf8'),
    ].join('\n');
    if (unowned.size) {
        throw new Error(`demo/owners.js names unknown items:\n${[ ...unowned ].join('\n')}`);
    }
    cache = {stamp, css};
    return css;
}

module.exports = {build, parse};
