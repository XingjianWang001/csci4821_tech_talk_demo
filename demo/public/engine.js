// The demo engine, loaded on every demo-mode page (views/demo/layout.pug).
//
// Each slider is the progress between two keyframes: its skill all off and
// all on. The server draws a page at a keyframe (demo/skills.js `shown`);
// the shell (demo/public/shell.js) then posts new states while you drag, and
// this script shows them without a reload. At most one move is under way:
// the skills whose sliders are part way, going from one keyframe (`from`)
// to the other (`to`) together. A move is
// - a view transition from `from` to `to`, paused and held at the move's
//   progress: blocks named in demo/morph.css slide and resize, what appears
//   or goes fades, and the rest of the page crossfades;
// - under it, the live page at `to`, where every color and length the
//   moving skills' continuous items change is blended inline at the same
//   progress, so text reflows at its in-between size instead of stretching.
(function() {
    const skills = window.demoSkills;
    const html = document.documentElement;
    const SKILL_IDS = skills.SKILLS.map((s) => s.id);

    // What the shell sent last, and the keyframe the page is drawn at.
    let values = skills.parse(html.dataset.demo);
    let rest = keyframe(values);
    let move = null;
    let live = false;

    window.demoOn = (id) => skills.on(values, id);

    // A state with every part-way skill drawn off, as the server draws it.
    function keyframe(state) {
        const out = {};
        for (const id of SKILL_IDS) out[id] = state[id] === 100 ? 100 : 0;
        return out;
    }

    // ---- drawing a keyframe ----

    function setClasses(state) {
        for (const id of Object.keys(skills.ITEMS)) {
            html.classList.toggle(`on-${id}`, skills.shown(state, id));
        }
    }

    function swapAttributes(state) {
        document.querySelectorAll('[data-swap]').forEach((el) => {
            const [ attr, id, off, on ] = JSON.parse(el.dataset.swap);
            el.setAttribute(attr, skills.shown(state, id) ? on : off);
        });
    }

    function draw(state) {
        clearBlend();
        setClasses(state);
        swapAttributes(state);
        html.dataset.demo = skills.serialize(values);
    }

    // ---- blending the continuous items ----

    const PROPS = [
        'color', 'background-color', 'fill', 'stroke', 'outline-color', 'text-decoration-color',
        'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
        'opacity', 'font-size', 'line-height', 'letter-spacing',
        'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
        'row-gap', 'column-gap', 'max-width', 'min-height',
        'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
        'border-top-left-radius', 'border-top-right-radius',
        'border-bottom-left-radius', 'border-bottom-right-radius',
    ];
    // Replaced and SVG elements get their box size blended too (the marks).
    const BOX = [ 'width', 'height' ];

    const RGB = /^rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? \/? ?([\d.]+))?\)$/;

    // Colors blend premultiplied by alpha, so fading a fill out to
    // transparent never passes through grey.
    function parseValue(text) {
        let m = RGB.exec(text);
        if (m) {
            const a = m[4] === undefined ? 1 : +m[4];
            return {kind : 'rgb', v : [ m[1] * a, m[2] * a, m[3] * a, a ]};
        }
        m = /^(-?[\d.]+)px$/.exec(text);
        if (m) return {kind : 'px', v : [ +m[1] ]};
        if (/^-?[\d.]+$/.test(text)) return {kind : 'num', v : [ +text ]};
        return null;
    }

    function format(kind, v) {
        if (kind === 'px') return `${v[0]}px`;
        if (kind === 'num') return `${v[0]}`;
        const a = Math.min(1, Math.max(0, v[3]));
        const c = v.slice(0, 3).map((x) => Math.round(Math.min(255, Math.max(0, a ? x / a : 0))));
        return `rgb(${c.join(' ')} / ${a})`;
    }

    function propsFor(el) {
        return el instanceof SVGSVGElement || el instanceof HTMLImageElement
            ? PROPS.concat(BOX) : PROPS;
    }

    function snapshot(els) {
        return els.map((el) => {
            const cs = getComputedStyle(el);
            const values = {};
            for (const p of propsFor(el)) values[p] = cs.getPropertyValue(p);
            return values;
        });
    }

    // Inline values the engine set last time, so they can be taken off.
    let blended = new Map();

    function clearBlend() {
        for (const [ el, props ] of blended) {
            for (const p of props) el.style.removeProperty(p);
        }
        blended = new Map();
    }

    // Reads, for the page drawn at `to`, every value that each item of the
    // move changes: the page as drawn, and the page with that one item back
    // at `from`. Read once per move; seeking only mixes them. Discrete items
    // are read too: a size or color one switches is blended like any other,
    // and only what cannot blend is left to the crossfade.
    function measure(m) {
        const ids = Object.keys(skills.ITEMS).filter((id) =>
            skills.ITEMS[id].kind !== 'behav' && m.ids.includes(skills.ITEMS[id].skill));
        if (!ids.length) return null;
        html.classList.add('demo-snap');
        const els = [ html, ...document.querySelectorAll('body, body *') ];
        const at = snapshot(els);
        const back = ids.map((id) => {
            html.classList.toggle(`on-${id}`);
            const s = snapshot(els);
            html.classList.toggle(`on-${id}`);
            return s;
        });
        getComputedStyle(html).color;  // settle before transitions return
        html.classList.remove('demo-snap');
        return {els, at, back};
    }

    // Blends the page drawn at `to` back toward `from` by 1 - q.
    function blend(m, q) {
        clearBlend();
        const b = m.blend;
        if (!b) return;
        const w = 1 - q;
        b.els.forEach((el, i) => {
            const target = b.at[i];
            const set = [];
            for (const p of Object.keys(target)) {
                const to = parseValue(target[p]);
                let sum = null;
                let changed = false;
                for (let k = 0; k < b.back.length; k++) {
                    const fromText = b.back[k][i][p];
                    if (fromText === target[p]) continue;
                    const from = parseValue(fromText);
                    changed = true;
                    if (!to || !from || from.kind !== to.kind) {
                        // Not blendable (auto, normal, keywords): switch halfway.
                        if (w > 0.5) {
                            el.style.setProperty(p, fromText);
                            set.push(p);
                        }
                        sum = null;
                        break;
                    }
                    sum = sum || to.v.slice();
                    from.v.forEach((x, j) => { sum[j] += (x - to.v[j]) * w; });
                }
                if (changed && sum) {
                    el.style.setProperty(p, format(to.kind, sum));
                    set.push(p);
                }
            }
            if (set.length) blended.set(el, set);
        });
    }

    // ---- moves ----

    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const canMorph = typeof document.startViewTransition === 'function';
    const CLOCK = 1000;  // the pseudo-elements' duration (demo/morph.css)

    function partWay(state) {
        return SKILL_IDS.filter((id) => state[id] > 0 && state[id] < 100);
    }

    // Progress of a move at `state`: how far its skills are from `from`.
    function progressOf(m, state) {
        const qs = m.ids.map((id) => Math.abs(state[id] - m.from[id]) / 100);
        return qs.reduce((a, b) => a + b, 0) / qs.length;
    }

    // ---- which blocks need a crossfade ----

    // What a viewer can see of an element besides its box and the blended
    // values: layout mechanics (display, flex, grid) show in the boxes.
    const SHAPE = [
        'font-family', 'font-weight', 'font-style', 'text-transform', 'text-decoration-line',
        'list-style-type', 'background-image', 'box-shadow', 'visibility', 'transform',
        'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    ];

    function looks(els) {
        html.classList.add('demo-snap');
        const out = els.map((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return {
                x : Math.round(r.left + scrollX),
                y : Math.round(r.top + scrollY),
                // A display: contents wrapper has no box of its own to see.
                size : cs.display === 'contents' ? 'none' : `${Math.round(r.width)},${Math.round(r.height)}`,
                props : SHAPE.map((p) => cs.getPropertyValue(p)).join('|') +
                    `|${el.getAttribute('placeholder') || ''}`,
            };
        });
        getComputedStyle(html).color;
        html.classList.remove('demo-snap');
        return out;
    }

    function named(el) {
        return el === html || getComputedStyle(el).viewTransitionName !== 'none';
    }

    // Sorts the named blocks by what the move does to them, comparing the
    // page at `from` (`before`) with the page at `to` blended all the way
    // back (`after`), so only what blending cannot do shows:
    // - `live`: nothing; the live page, blended, is the in-between, so it
    //   shows alone and where it is;
    // - `slide`: it only moves (something before it came or went), so its
    //   live copy rides the box from the old place to the new;
    // - the rest crossfade old into new while the box moves and resizes.
    function sortBlocks(m, els, before, after) {
        const index = new Map(els.map((el, i) => [ el, i ]));
        const layerOf = (el) => {
            let layer = el.parentElement;
            while (!named(layer)) layer = layer.parentElement;
            return layer;
        };
        const dirty = new Set();
        const moved = new Set();
        els.forEach((el, i) => {
            const a = before[i];
            const b = after[i];
            if (el === html || el === document.body) {
                if (a.props !== b.props) dirty.add(html);
                return;
            }
            if (window.demoDebug && (a.size !== b.size || a.props !== b.props)) {
                const pa = a.props.split('|'), pb = b.props.split('|');
                (m.diffs = m.diffs || []).push(`${label(el)} size ${a.size}->${b.size} ` +
                    SHAPE.filter((p, j) => pa[j] !== pb[j]).map((p) => `${p} ${pa[SHAPE.indexOf(p)]}->${pb[SHAPE.indexOf(p)]}`).join('; '));
            }
            if (a.size === 'none' || b.size === 'none') return;
            if (named(el)) {
                if (a.size !== b.size || a.props !== b.props) dirty.add(el);
                else if (a.x !== b.x || a.y !== b.y) moved.add(el);
                return;
            }
            const layer = layerOf(el);
            const k = index.get(layer);
            const rel = (s, l) => `${s.x - l.x},${s.y - l.y}`;
            if (a.size !== b.size || a.props !== b.props ||
                rel(a, before[k]) !== rel(b, after[k])) {
                dirty.add(layer);
            }
        });
        m.marked = [];
        for (const el of els) {
            if (!named(el) || dirty.has(el)) continue;
            el.style.setProperty('view-transition-class', moved.has(el) ? 'slide' : 'live');
            m.marked.push(el);
        }
        if (window.demoDebug) {
            m.why = {dirty : [ ...dirty ].map(label), moved : [ ...moved ].map(label)};
        }
    }

    function label(el) {
        return el === html ? 'ROOT' : `${el.tagName.toLowerCase()}.${el.className}`;
    }

    function unmark(m) {
        for (const el of m.marked || []) el.style.removeProperty('view-transition-class');
    }

    function start(ids, state) {
        const from = {...rest};
        const to = {...rest};
        for (const id of ids) to[id] = 100 - from[id];
        const m = {ids, from, to, q : progressOf({ids, from}, state), anims : null};
        move = m;
        if (!canMorph || calm.matches) {
            draw(m.q >= 0.5 ? to : from);
            return;
        }
        const els = [ html, ...document.querySelectorAll('body, body *') ];
        const before = looks(els);
        m.vt = document.startViewTransition(() => {
            // Captured at the full keyframe, so each box's end is its box at
            // `to`; the blend starts once the transition holds.
            draw(to);
            m.blend = measure(m);
            blend(m, 0);
            const after = looks(els);
            clearBlend();
            sortBlocks(m, els, before, after);
        });
        m.vt.ready.then(() => {
            m.anims = document.getAnimations().filter((a) =>
                a.effect && String(a.effect.pseudoElement).startsWith('::view-transition'));
            for (const a of m.anims) a.pause();
            seek(m, m.q);
        }, (e) => { if (window.demoDebug) console.log('vt failed', e && e.message); });
        m.vt.finished.finally(() => unmark(m));
    }

    function seek(m, q) {
        m.q = q;
        if (!m.vt) {
            draw(q >= 0.5 ? m.to : m.from);
            return;
        }
        const t0 = performance.now();
        if (m.blend && !window.demoNoBlend) blend(m, q);
        if (window.demoDebug) {
            getComputedStyle(document.body).height;
            (window.demoTimes = window.demoTimes || []).push(performance.now() - t0);
        }
        if (m.anims) {
            for (const a of m.anims) a.currentTime = q * CLOCK;
        }
    }

    // Ends the move at `to` (done) or back at `from`, at once.
    function finish(done) {
        const m = move;
        move = null;
        rest = done ? m.to : m.from;
        if (!m.vt) {
            draw(rest);
            return;
        }
        m.vt.skipTransition();
        m.vt.updateCallbackDone.then(() => {
            if (!move) draw(rest);
        });
        if (!done) draw(rest);
    }

    function apply(next) {
        values = next;
        const mids = partWay(next);
        if (move) {
            const same = SKILL_IDS.every((id) =>
                move.ids.includes(id) || next[id] === move.from[id]);
            if (same && mids.every((id) => move.ids.includes(id))) {
                const q = progressOf(move, next);
                if (!mids.length) return finish(q >= 0.5);
                return seek(move, q);
            }
            finish(move.q >= 0.5);
        }
        const ends = keyframe(next);
        const jumped = SKILL_IDS.some((id) => !mids.includes(id) && ends[id] !== rest[id]);
        if (jumped) {
            for (const id of SKILL_IDS) if (!mids.includes(id)) rest[id] = ends[id];
            draw(rest);
        }
        if (mids.length) start(mids, next);
    }

    // ---- talking to the shell ----

    let pending = null;
    window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'demo:state') return;
        if (pending === null) {
            requestAnimationFrame(() => {
                live = true;
                apply(skills.parse(pending));
                pending = null;
            });
        }
        pending = e.data.state;
    });

    window.addEventListener('resize', () => {
        if (!move) return;
        const q = move.q;
        finish(false);
        apply(values);
        if (move) seek(move, q);
    });

    // Draw the keyframe and start any move the state has part way (blending
    // needs the browser), then tell the shell where the frame is, so it can
    // follow navigation.
    function ready() {
        draw(rest);
        const mids = partWay(values);
        if (mids.length) start(mids, values);
        if (window.parent !== window) {
            window.parent.postMessage(
                {type : 'demo:ready', path : location.pathname + location.search, title : document.title},
                location.origin);
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ready);
    } else {
        ready();
    }

    window.demoEngine = {get move() { return move; }, apply : (text) => apply(skills.parse(text))};
})();
