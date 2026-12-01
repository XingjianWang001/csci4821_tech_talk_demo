// The demo engine, loaded on every demo-mode page (views/demo/layout.pug).
//
// The server renders a page for one slider state. The shell (demo/public/
// shell.js) then posts new states while you drag, and this script applies
// them without a reload:
// - discrete items: the on-<ID> classes on <html> (demo/css.js gates every
//   rule on them) and data-swap attributes; crossing a threshold crossfades
//   the page from the old state to the new;
// - continuous items part way along their range: the page is styled with
//   the item on and with it off, and every color and length that differs is
//   blended inline, so a slider at 40% sits 40% of the way between the two.
(function() {
    const skills = window.demoSkills;
    const html = document.documentElement;
    let state = skills.parse(html.dataset.demo);
    let live = false;

    window.demoOn = (id) => skills.on(state, id);

    // ---- blending ----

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

    function elements() {
        return [ html, ...document.querySelectorAll('body, body *') ];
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

    function setClasses(ids) {
        for (const id of Object.keys(skills.ITEMS)) html.classList.toggle(`on-${id}`, ids.has(id));
    }

    function onIds(s) {
        return new Set(Object.keys(skills.ITEMS).filter((id) => skills.on(s, id)));
    }

    // Snapshots depend only on which items are on and which are part way,
    // so dragging one slider within a range reuses them.
    let cache = {key : null};

    function blend(partial) {
        clearBlend();
        if (!partial.length) return;
        const key = `${[ ...onIds(state) ].join()}|${partial.join()}|${innerWidth}`;
        if (cache.key !== key) {
            html.classList.add('demo-snap');
            const els = elements();
            const on = snapshot(els);
            const offs = partial.map((id) => {
                html.classList.remove(`on-${id}`);
                const off = snapshot(els);
                html.classList.add(`on-${id}`);
                return off;
            });
            getComputedStyle(html).color;  // settle before transitions return
            html.classList.remove('demo-snap');
            cache = {key, els, on, offs};
        }
        const weights = partial.map((id) => 1 - skills.progress(state, id));
        cache.els.forEach((el, i) => {
            const target = cache.on[i];
            const set = [];
            for (const p of Object.keys(target)) {
                const to = parseValue(target[p]);
                let sum = null;
                let changed = false;
                for (let k = 0; k < partial.length; k++) {
                    const fromText = cache.offs[k][i][p];
                    if (fromText === target[p]) continue;
                    const from = parseValue(fromText);
                    changed = true;
                    if (!to || !from || from.kind !== to.kind) {
                        // Not blendable (auto, normal, keywords): switch halfway.
                        if (weights[k] > 0.5) {
                            el.style.setProperty(p, fromText);
                            set.push(p);
                        }
                        sum = null;
                        break;
                    }
                    sum = sum || to.v.slice();
                    from.v.forEach((x, j) => { sum[j] += (x - to.v[j]) * weights[k]; });
                }
                if (changed && sum) {
                    el.style.setProperty(p, format(to.kind, sum));
                    set.push(p);
                }
            }
            if (set.length) blended.set(el, set);
        });
    }

    // ---- discrete changes ----

    function visible(el) {
        return el.getClientRects().length > 0;
    }

    function swapAttributes() {
        document.querySelectorAll('[data-swap]').forEach((el) => {
            const [ attr, id, off, on ] = JSON.parse(el.dataset.swap);
            el.setAttribute(attr, skills.on(state, id) ? on : off);
        });
    }

    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    // Crossing a threshold crossfades the whole page from the old state to
    // the new one (a same-document view transition), so swapped copy and
    // removed pieces fade too, not only what appears. Dragging within a
    // range changes no discrete item and stays live, with no transition.
    const crossfade = typeof document.startViewTransition === 'function';
    let transition = null;

    function apply(next) {
        const discreteChanged = [ ...onIds(next) ].join() !== [ ...onIds(state) ].join();
        if (!live || calm.matches || !discreteChanged) return applyNow(next, false);
        if (!crossfade) return applyNow(next, true);
        // A newer crossing finishes the running fade at once.
        if (transition) transition.skipTransition();
        transition = document.startViewTransition(() => applyNow(next, false));
        transition.finished.finally(() => { transition = null; });
    }

    // `fadeIn`: without view transitions, at least fade in what appears.
    function applyNow(next, fadeIn) {
        const toggles = [ ...document.querySelectorAll('[data-show], [data-hide], [data-ghost]') ];
        const before = fadeIn ? toggles.map(visible) : null;

        state = next;
        html.dataset.demo = skills.serialize(state);
        clearBlend();
        const ids = onIds(state);
        setClasses(ids);
        swapAttributes();
        const partial = Object.keys(skills.ITEMS).filter((id) => {
            const p = skills.progress(state, id);
            return skills.ITEMS[id].kind === 'cont' && p > 0 && p < 1;
        });
        blend(partial);

        if (before) {
            toggles.forEach((el, i) => {
                if (!before[i] && visible(el)) {
                    el.animate([ {opacity : 0}, {opacity : 1} ], {duration : 260, easing : 'ease-out'});
                }
            });
        }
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
        cache = {key : null};
        applyNow(state, false);
    });

    // Render the server's state (blending needs the browser), then tell the
    // shell where the frame is, so it can follow navigation.
    function ready() {
        applyNow(state, false);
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
})();
