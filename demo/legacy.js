// The baseline's server behavior, for demo mode only. server.js hands a
// request here when the skill item that replaced the behavior is off for
// it (see demo/index.js `on`). Security fixes are not here: they stay on at
// every intensity (ADR 0002).
const bcrypt = require('bcrypt');
const data = require('../data');
const {FIELD_MESSAGES} = require('../resources/js/field-messages');
const {on} = require('./index');

function flash(req, message, type) {
    req.session.message = message;
    req.session.messageType = type || 'error';
}

// Copy that clarify rewrote (K5): its new wording, or the baseline's.
function say(req, clarified, baseline) {
    return on(req, 'K5') ? clarified : baseline;
}

// After logging in the baseline always went home; harden returns you to the
// page you came from (H8).
function afterAuth(req, takeReturnTo) {
    return on(req, 'H8') ? takeReturnTo(req) : '/';
}

// Usernames as typed (baseline) or trimmed (harden, H5).
function typedName(req, value) {
    if (typeof value !== 'string') return '';
    return on(req, 'H5') ? value.trim() : value;
}

async function findUser(req, username, password) {
    const candidates = on(req, 'H5')
        ? await data.getUsersBySignInName(username)
        : [ await data.getUserByUsername(username) ].filter(Boolean);
    for (const candidate of candidates) {
        if (await bcrypt.compare(password, candidate.password)) return candidate;
    }
    return null;
}

// Login before clarify put errors under the field (K6): a flash and a
// redirect back to an empty form.
async function login(req, res, takeReturnTo) {
    const username = typedName(req, req.body.username);
    const {password} = req.body;
    if (!username || !password) {
        flash(req, say(req, 'Enter your username and password.', 'Please enter username and password'));
        return res.redirect('/login');
    }
    const user = await findUser(req, username, password);
    if (!user) {
        flash(req, say(req, FIELD_MESSAGES.wrongCredentials, 'Invalid username or password'));
        return res.redirect('/login');
    }
    req.session.user = {id : user.id, username : user.username, isAdmin : user.isAdmin};
    flash(req, `Welcome back, ${user.username}!`, 'success');
    res.redirect(afterAuth(req, takeReturnTo));
}

async function register(req, res, takeReturnTo) {
    const username = typedName(req, req.body.username);
    const {password, password2} = req.body;
    if (!username || !password || !password2) {
        flash(req, say(req, 'Fill in a username and the password twice.', 'All fields are required'));
        return res.redirect('/register');
    }
    if (password !== password2) {
        flash(req, say(req, FIELD_MESSAGES.passwordMismatch, 'Passwords do not match'));
        return res.redirect('/register');
    }
    const hashed = await bcrypt.hash(password, 10);
    const userId = await data.addUser(username, hashed);
    if (userId === null) {
        flash(req, say(req, FIELD_MESSAGES.usernameTaken, 'Username already exists'));
        return res.redirect('/register');
    }
    req.session.user = {id : userId, username, isAdmin : 0};
    flash(req, say(req, `Account created. Welcome, ${username}!`, 'Registration successful'), 'success');
    res.redirect(afterAuth(req, takeReturnTo));
}

// The baseline's GET /logout, before logout became a POST form (H7).
function logout(req, res) {
    req.session.destroy(() => res.redirect('/'));
}

// The question box form before harden rejected blank posts (H3): only a
// missing title or content was refused, with a flash; spaces were fine.
// Returns the values to save, or null once it has answered.
function questionBox(req, res, backTo) {
    const {title, content} = req.body;
    if (!title || !content) {
        flash(req, say(req, 'Give your question box a title and some content.', 'Title and content are required'));
        res.redirect(backTo);
        return null;
    }
    return {title, content, ok : true};
}

module.exports = {login, register, logout, questionBox, say};
