// The skill sliders: every Impeccable skill that changed the app, in the
// fixed order the layers compose in, and the items each one changed.
// docs/skill-attribution.md explains where every item comes from.
//
// Item kinds:
//   cont   interpolates across `range` (default [0, 100]); its CSS is on
//          above the range's start and the demo engine blends the values
//   flip   discrete; switches on at `at` with a short transition
//   behav  behavior (server or script); switches on at `at`
//
// Shared by the server and the browser (the demo engine and the shell).
(function(root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.demoSkills = factory();
    }
})(this, function() {
    const SKILLS = [
        {
            id : 'colorize',
            what : 'Replaced Bootstrap blue, red and grey with a Shiba palette: cream page, sesame band, black-and-tan ink, one red-tan accent.',
            items : [
                {id : 'C1', kind : 'cont', label : 'Shiba palette'},
                {id : 'C3', kind : 'flip', at : 60, label : 'Ink Reply, red Delete'},
            ]
        },
        {
            id : 'typeset',
            what : 'Swapped Arial for Young Serif headings and Atkinson body text, set a type scale and shortened dates.',
            items : [
                {id : 'T2', kind : 'cont', label : 'Type scale and measure'},
                {id : 'T1', kind : 'flip', at : 30, label : 'Young Serif + Atkinson'},
                {id : 'T3', kind : 'flip', at : 50, label : 'Readable dates'},
                {id : 'T4', kind : 'flip', at : 70, label : 'List hierarchy'},
                {id : 'T5', kind : 'flip', at : 90, label : 'Drop this year'},
            ]
        },
        {
            id : 'layout',
            what : 'One 760px column instead of a sidebar grid, a lead question box, and the thread before the comment form.',
            items : [
                {id : 'L1', kind : 'cont', label : 'One column'},
                {id : 'L2', kind : 'flip', at : 30, label : 'Whole-row links'},
                {id : 'L3', kind : 'flip', at : 40, label : 'Lead question box'},
                {id : 'L4', kind : 'flip', at : 50, label : 'Thread before form'},
                {id : 'L5', kind : 'flip', at : 70, label : 'Quiet owner actions'},
                {id : 'L6', kind : 'flip', at : 90, label : 'Page numbers'},
            ]
        },
        {
            id : 'distill',
            what : 'Removed the sidebar, quieted the thread actions and cut the header to one greeting and one Shiba.',
            items : [
                {id : 'S1', kind : 'flip', at : 20, label : 'No sidebar'},
                {id : 'S2', kind : 'flip', at : 40, label : 'Quiet Reply'},
                {id : 'S3', kind : 'flip', at : 55, label : 'Reply rule once'},
                {id : 'S4', kind : 'behav', at : 65, label : 'One filled button'},
                {id : 'S5', kind : 'flip', at : 80, label : 'Name-only header'},
                {id : 'S6', kind : 'flip', at : 95, label : 'One Shiba above the fold'},
            ]
        },
        {
            id : 'clarify',
            what : 'One name for everything, plain rules for anonymity and replies, and errors that say what to do next.',
            items : [
                {id : 'K1', kind : 'flip', at : 15, label : 'Question Box Blog'},
                {id : 'K2', kind : 'flip', at : 25, label : 'One noun'},
                {id : 'K3', kind : 'flip', at : 35, label : 'Plural counts'},
                {id : 'K4', kind : 'flip', at : 45, label : 'Anonymity and reply rules'},
                {id : 'K5', kind : 'behav', at : 55, label : 'Specific messages'},
                {id : 'K6', kind : 'behav', at : 65, label : 'Errors under the field'},
                {id : 'K7', kind : 'flip', at : 75, label : 'Quiet empty heading'},
                {id : 'K8', kind : 'flip', at : 85, label : 'Viewer-aware invite'},
                {id : 'K9', kind : 'flip', at : 95, label : 'New Box on phones'},
            ]
        },
        {
            id : 'bolder',
            what : 'Gave the home page and the thread one bold moment each: a Shiba hero and a display numeral.',
            items : [
                {id : 'B1', kind : 'flip', at : 20, label : 'Home hero'},
                {id : 'B2', kind : 'flip', at : 45, label : 'Count numeral'},
                {id : 'B3', kind : 'flip', at : 60, label : 'Sleepy empty thread'},
                {id : 'B4', kind : 'cont', range : [ 60, 100 ], label : 'Hero at display size'},
            ]
        },
        {
            id : 'polish',
            what : 'Aligned buttons, straight dividers, a dismissible flash, dated edits and busy labels.',
            items : [
                {id : 'P1', kind : 'cont', label : 'Buttons and meta lines'},
                {id : 'P2', kind : 'cont', label : 'Straight dividers'},
                {id : 'P3', kind : 'flip', at : 30, label : 'Dismissible flash'},
                {id : 'P4', kind : 'cont', range : [ 30, 100 ], label : 'Flash joins the band'},
                {id : 'P5', kind : 'flip', at : 50, label : 'Dated edit'},
                {id : 'P6', kind : 'flip', at : 60, label : 'Word-boundary excerpts'},
                {id : 'P7', kind : 'behav', at : 75, label : 'Dialog and busy labels'},
                {id : 'P8', kind : 'flip', at : 90, label : 'Skip link'},
            ]
        },
        {
            id : 'delight',
            what : 'Added an original Shiba: the brand mark, a lost 404 pup, paw badges and a warm posted note.',
            items : [
                {id : 'D1', kind : 'flip', at : 20, label : 'Shiba mark'},
                {id : 'D2', kind : 'flip', at : 35, label : 'Paw Admin badge'},
                {id : 'D3', kind : 'flip', at : 50, label : 'Lost and sleepy Shibas'},
                {id : 'D4', kind : 'flip', at : 65, label : 'Admin reveal tag'},
                {id : 'D5', kind : 'behav', at : 80, label : 'Posted acknowledgement'},
                {id : 'D6', kind : 'flip', at : 95, label : 'Rise-in motion'},
            ]
        },
        {
            id : 'adapt',
            what : 'Under 520px: a one-row header, a compact hero and the flash right under the header.',
            hint : 'Switch the frame to phone width to see it.',
            items : [
                {id : 'A1', kind : 'flip', at : 40, label : 'One-row phone header'},
                {id : 'A2', kind : 'flip', at : 55, label : 'Compact phone hero'},
                {id : 'A3', kind : 'flip', at : 70, label : 'Flash under the header'},
                {id : 'A4', kind : 'flip', at : 90, label : 'Clamped lead preview'},
            ]
        },
        {
            id : 'onboard',
            what : 'Invited the first answer on an empty lead and told guests the reply and anonymity rules before they join.',
            items : [
                {id : 'O1', kind : 'flip', at : 40, label : 'Be the first to answer'},
                {id : 'O2', kind : 'flip', at : 70, label : 'Rules for guests'},
            ]
        },
        {
            id : 'harden',
            what : 'Inline errors and statuses instead of alerts, kept drafts, trimmed names and a POST logout.',
            hint : 'Behavioral: visible when errors trigger.',
            items : [
                {id : 'H1', kind : 'behav', at : 20, label : 'Inline status, real dialog'},
                {id : 'H2', kind : 'behav', at : 35, label : 'Feedback where it happens'},
                {id : 'H3', kind : 'behav', at : 50, label : 'No blank posts'},
                {id : 'H4', kind : 'behav', at : 60, label : 'Drafts survive'},
                {id : 'H5', kind : 'behav', at : 70, label : 'Trimmed usernames'},
                {id : 'H6', kind : 'behav', at : 75, label : 'Focus the first problem'},
                {id : 'H7', kind : 'flip', at : 85, label : 'POST logout'},
                {id : 'H8', kind : 'behav', at : 95, label : 'Return to your page'},
            ]
        },
    ];

    const ITEMS = {};
    for (const skill of SKILLS) {
        for (const item of skill.items) {
            item.skill = skill.id;
            if (item.kind === 'cont') item.range = item.range || [ 0, 100 ];
            ITEMS[item.id] = item;
        }
    }

    // Intensities are whole percentages, 0-100, keyed by skill id.
    function clamp(n) {
        const v = Math.round(Number(n));
        return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0;
    }

    // "colorize.40~typeset.100" <-> {colorize: 40, typeset: 100}. Missing
    // skills are 0. The same string is the cookie value and the shell's query.
    function parse(text) {
        const state = {};
        for (const skill of SKILLS) state[skill.id] = 0;
        for (const part of String(text || '').split('~')) {
            const [ id, value ] = part.split('.');
            if (id in state) state[id] = clamp(value);
        }
        return state;
    }

    function serialize(state) {
        return SKILLS.map((s) => `${s.id}.${clamp(state[s.id])}`).join('~');
    }

    // A slider is the progress between two keyframes: its skill all off (0)
    // and all on (100). Every item of the skill moves together.
    function progress(state, id) {
        return clamp(state[ITEMS[id].skill]) / 100;
    }

    // Behavior (server routes, main.js checks) has no in-between: an item
    // takes effect once its skill is past halfway.
    function on(state, id) {
        return progress(state, id) >= 0.5;
    }

    // The keyframe a page is drawn at: an item is shown on only at 100. A
    // skill part way is drawn off; the engine then runs the transition to
    // on and holds it at the slider's progress.
    function shown(state, id) {
        return progress(state, id) === 1;
    }

    // The class list for <html>: one on-<ID> per item shown on.
    function classes(state) {
        return Object.keys(ITEMS).filter((id) => shown(state, id)).map((id) => `on-${id}`);
    }

    return {SKILLS, ITEMS, parse, serialize, progress, on, shown, classes, clamp};
});
