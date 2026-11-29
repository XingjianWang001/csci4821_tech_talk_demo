// The one place field-error wording lives. server.js requires this file and
// the browser loads it before main.js, so a problem reads the same whichever
// side caught it.
(function (root) {
    const FIELD_MESSAGES = {
        empty : 'Write something here first.',
        spaces : "Spaces alone don't count. Write something here.",
        passwordMismatch :
            "The passwords don't match. Enter the same password in both fields.",
        usernameTaken : 'That username is taken. Choose a different one.',
        // Deliberately the same for an unknown user and a wrong password.
        wrongCredentials :
            "That username and password don't match. Check them and try again."
    };

    // Fields with wording of their own, by field name, so each names what's
    // missing. A field with `allowSpaces` only has to be non-empty: spaces are
    // real characters in a password. Every other field (content) gets the
    // general wording.
    const BLANK_WORDING = {
        title : {empty : 'Give your question box a title.',
                 spaces :
                     "Spaces alone don't count. Give your question box a title."},
        username : {empty : 'Enter your username.',
                     spaces : "Spaces alone don't count. Enter your username."},
        password : {empty : 'Enter your password.', allowSpaces : true},
        password2 : {empty : 'Enter your password again to confirm it.',
                     allowSpaces : true}
    };
    const GENERAL_WORDING = {empty : FIELD_MESSAGES.empty,
                             spaces : FIELD_MESSAGES.spaces};

    // The message for the required field `name` when it is empty or only
    // whitespace, or '' when it's filled.
    function blankMessage(value, name) {
        const wording = BLANK_WORDING[name] || GENERAL_WORDING;
        if (typeof value !== 'string' || value === '') return wording.empty;
        if (!wording.allowSpaces && value.trim() === '') return wording.spaces;
        return '';
    }

    // The same check for a form field in the browser, by its name.
    function fieldBlankMessage(field) {
        return blankMessage(field.value, field.name);
    }

    const api = {FIELD_MESSAGES, blankMessage, fieldBlankMessage};
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.FieldMessages = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
