// Demo mode (ADR 0001): /demo shows the demo shell around the running app,
// with one intensity slider per skill. Requests that carry the `demo` cookie
// render the union templates in views/demo/ with each skill at its
// intensity; every other request gets the app exactly as it is.
const path = require('path');
const express = require('express');
const skills = require('./skills');
const css = require('./css');

const COOKIE = 'demo';

function readCookie(req, name) {
    for (const part of (req.headers.cookie || '').split(';')) {
        const [ key, ...rest ] = part.trim().split('=');
        if (key === name) return decodeURIComponent(rest.join('='));
    }
    return null;
}

// Whether a skill item is on for this request. Outside demo mode the app is
// the real app, so every item is on.
function on(req, id) {
    return !req.demo || skills.on(req.demo, id);
}

// Dates the way each side printed them. The baseline used the server's
// locale; typeset's first pass (T3) kept the year on every date.
const fullDate = new Intl.DateTimeFormat('en-US', {
    month : 'short',
    day : 'numeric',
    year : 'numeric',
    hour : 'numeric',
    minute : '2-digit'
});
const dates = {
    baseDay : (value) => new Date(value).toLocaleDateString(),
    baseTime : (value) => new Date(value).toLocaleString(),
    full : (value) => fullDate.format(new Date(value)),
};

function install(app) {
    app.use((req, res, next) => {
        const raw = readCookie(req, COOKIE);
        req.demo = raw === null ? null : skills.parse(raw);
        res.locals.demoOn = (id) => on(req, id);
        if (!req.demo) return next();

        const state = req.demo;
        const pick = (id, off, onValue) => skills.shown(state, id) ? onValue : off;
        res.locals.demo = {
            state : skills.serialize(state),
            classes : [ 'demo', ...skills.classes(state) ].join(' '),
            dates,
            pick,
            // An attribute whose value changes with an item: rendered for the
            // current state, and data-swap lets the engine flip it live.
            // Use as &attributes(demo.swap('placeholder', 'P1', a, b)).
            swap : (attr, id, off, onValue) => ({
                [attr] : pick(id, off, onValue),
                // An array: Pug writes it as JSON, quoted safely.
                'data-swap' : [ attr, id, off, onValue ],
            }),
        };
        // Pages render their union template from views/demo/.
        const render = res.render.bind(res);
        res.render = (view, ...rest) =>
            render(view.startsWith('demo/') ? view : `demo/${view}`, ...rest);
        next();
    });

    app.use('/demo/assets', express.static(path.join(__dirname, 'public')));
    app.get('/demo/skills.js', (req, res) => res.sendFile(path.join(__dirname, 'skills.js')));
    app.get('/demo/app.css', (req, res) => {
        res.type('css').send(css.build());
    });

    // The shell. ?s=colorize.40~typeset.100 restores a shared state;
    // otherwise it picks up where this browser left off, or starts at 0.
    app.get('/demo', (req, res) => {
        const state = skills.parse(req.query.s ?? readCookie(req, COOKIE) ?? '');
        res.cookie(COOKIE, skills.serialize(state), {sameSite : 'lax', path : '/'});
        res.render('demo/shell', {
            title : 'Skill sliders',
            skills : skills.SKILLS,
            state,
        });
    });

    app.get('/demo/exit', (req, res) => {
        res.clearCookie(COOKIE, {path : '/'});
        res.redirect('/');
    });
}

module.exports = {install, on};
