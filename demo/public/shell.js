// The demo shell (/demo). Keeps one slider state, and on every change:
// writes it to the `demo` cookie (so the server renders the next page the
// frame loads at these intensities), to the URL (?s=..., to share or
// reload), and posts it to the frame, whose engine applies it live.
(function() {
    const skills = window.demoSkills;
    const frame = document.getElementById('app');
    const pathOut = document.getElementById('frame-path');
    const params = new URLSearchParams(location.search);

    const state = skills.parse(params.get('s') ?? readCookie() ?? '');
    const sliders = {};
    document.querySelectorAll('.skill').forEach((row) => {
        sliders[row.dataset.skill] = {
            row,
            input : row.querySelector('.range'),
            value : row.querySelector('.skill-value'),
            ticks : [ ...row.querySelectorAll('.tick') ],
            items : [ ...row.querySelectorAll('.item') ],
        };
    });

    function readCookie() {
        const m = /(?:^|;\s*)demo=([^;]*)/.exec(document.cookie);
        return m ? decodeURIComponent(m[1]) : null;
    }

    // ---- state out: cookie, URL, frame, and the panel itself ----

    function render() {
        for (const [ id, s ] of Object.entries(sliders)) {
            const t = state[id];
            s.input.value = t;
            s.value.textContent = `${t}%`;
            s.input.setAttribute('aria-valuetext', `${t}%`);
            s.row.classList.toggle('is-on', t > 0);
            s.ticks.forEach((tick) => {
                tick.classList.toggle('is-passed', skills.on(state, tick.dataset.item));
            });
            s.items.forEach((item) => {
                const p = skills.progress(state, item.dataset.item);
                item.classList.toggle('is-on', p >= 1);
                item.classList.toggle('is-partial', p > 0 && p < 1);
            });
        }
    }

    // ?s=<state>&p=<frame path>, written by hand so the state's "~" and "."
    // stay readable in the address bar.
    const query = {s : params.get('s'), p : params.get('p')};
    function setQuery(key, value) {
        query[key] = value;
        const parts = [];
        if (query.s) parts.push(`s=${query.s}`);
        if (query.p) parts.push(`p=${encodeURIComponent(query.p)}`);
        history.replaceState(null, '', `${location.pathname}${parts.length ? `?${parts.join('&')}` : ''}`);
    }

    let urlTimer = null;
    function publish() {
        const text = skills.serialize(state);
        document.cookie = `demo=${encodeURIComponent(text)}; path=/; SameSite=Lax`;
        clearTimeout(urlTimer);
        urlTimer = setTimeout(() => setQuery('s', text), 200);
        if (frame.contentWindow) {
            frame.contentWindow.postMessage({type : 'demo:state', state : text}, location.origin);
        }
        render();
    }

    function set(id, value) {
        state[id] = skills.clamp(value);
    }

    // Tick labels: each goes in the first row where it doesn't touch the
    // label before it, so close or shared thresholds stack instead of
    // overlapping. Labels are laid out (only invisible) at rest.
    const ROW = 14;
    function layoutTicks() {
        for (const s of Object.values(sliders)) {
            const rowsEnd = [];
            const placed = s.ticks
                .map((tick) => ({tick, label : tick.querySelector('.tick-label')}))
                .sort((a, b) => a.tick.offsetLeft - b.tick.offsetLeft);
            for (const {tick, label} of placed) {
                label.style.top = '';
                const box = label.getBoundingClientRect();
                let row = rowsEnd.findIndex((end) => box.left > end + 6);
                if (row === -1) row = rowsEnd.length;
                rowsEnd[row] = box.right;
                label.style.top = `${8 + row * ROW}px`;
                tick.classList.remove('tick--low');
            }
            s.row.style.setProperty('--tick-rows', Math.max(1, rowsEnd.length));
        }
    }
    layoutTicks();
    window.addEventListener('resize', layoutTicks);

    // ---- input ----

    for (const [ id, s ] of Object.entries(sliders)) {
        s.input.addEventListener('input', () => {
            stopPlay();
            set(id, s.input.value);
            publish();
        });
        s.input.addEventListener('pointerdown', () => s.row.classList.add('is-dragging'));
        const done = () => s.row.classList.remove('is-dragging');
        s.input.addEventListener('pointerup', done);
        s.input.addEventListener('pointercancel', done);
        s.input.addEventListener('blur', done);
    }

    document.querySelector('[data-action="reset"]').addEventListener('click', () => {
        stopPlay();
        for (const id of Object.keys(sliders)) set(id, 0);
        publish();
    });
    document.querySelector('[data-action="max"]').addEventListener('click', () => {
        stopPlay();
        for (const id of Object.keys(sliders)) set(id, 100);
        publish();
    });

    // Desktop / phone width. Adapt's slider works at either width; it just
    // shows its changes only in the narrow frame.
    const widthButtons = document.querySelectorAll('[data-width]');
    function setWidth(mode) {
        document.body.classList.toggle('is-phone', mode === 'phone');
        widthButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.width === mode)));
    }
    widthButtons.forEach((b) => b.addEventListener('click', () => setWidth(b.dataset.width)));

    // ---- auto-play: each skill in composition order rises to 100 ----

    const playButton = document.querySelector('[data-action="play"]');
    const pace = document.getElementById('pace');
    let play = null;

    function startPlay() {
        const order = skills.SKILLS.map((s) => s.id);
        if (order.every((id) => state[id] === 100)) {
            for (const id of order) set(id, 0);
            publish();
        }
        playButton.setAttribute('aria-pressed', 'true');
        playButton.textContent = 'Stop';
        let index = order.findIndex((id) => state[id] < 100);
        let last = performance.now();
        // Sliders hold whole percents, so the exact position is kept here.
        let exact = index === -1 ? 0 : state[order[index]];
        const step = (now) => {
            if (!play) return;
            if (index === -1 || index >= order.length) return stopPlay();
            const id = order[index];
            const seconds = Number(pace.value);
            exact = Math.min(100, exact + (now - last) / (seconds * 10));
            last = now;
            if (Math.floor(exact) !== state[id]) {
                set(id, Math.floor(exact));
                sliders[id].row.scrollIntoView({block : 'nearest', behavior : 'smooth'});
                publish();
            }
            if (exact >= 100) {
                index++;
                exact = index < order.length ? state[order[index]] : 0;
            }
            play = requestAnimationFrame(step);
        };
        play = requestAnimationFrame(step);
    }

    function stopPlay() {
        if (!play) return;
        cancelAnimationFrame(play);
        play = null;
        playButton.setAttribute('aria-pressed', 'false');
        playButton.textContent = 'Auto-play';
    }

    playButton.addEventListener('click', () => (play ? stopPlay() : startPlay()));
    // Any manual input stops auto-play: the slider handlers above, and
    // keys or clicks anywhere else in the panel.
    document.querySelector('.panel').addEventListener('keydown', stopPlay);

    // ---- the frame ----

    // The engine in the frame says where it is after every load; keep the
    // path in view and in the URL (?p=), so a reload returns to it.
    window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'demo:ready') return;
        pathOut.textContent = e.data.path;
        setQuery('p', e.data.path === '/' ? null : e.data.path);
        // A page that loaded mid-drag may be a step behind.
        frame.contentWindow.postMessage(
            {type : 'demo:state', state : skills.serialize(state)}, location.origin);
    });

    const start = params.get('p');
    if (start && start.startsWith('/') && !start.startsWith('//') && !start.startsWith('/demo')) {
        frame.src = start;
    }

    publish();
})();
