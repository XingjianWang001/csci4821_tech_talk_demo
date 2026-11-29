// The one place field-error wording lives. server.js requires this file and
// the browser loads it before main.js, so a problem reads the same whichever
// side caught it.
(function (root) {
    const FIELD_MESSAGES = {
        empty : 'Write something here first.',
        spaces : "Spaces alone don't count. Write something here.",
        // The title has its own wording, so it names what's missing.
        titleEmpty : 'Give your question box a title.',
        titleSpaces : "Spaces alone don't count. Give your question box a title.",
        // So do the sign-in fields.
        usernameEmpty : 'Enter your username.',
        usernameSpaces : "Spaces alone don't count. Enter your username.",
        passwordEmpty : 'Enter your password.',
        password2Empty : 'Enter your password again to confirm it.',
        passwordMismatch :
            "The passwords don't match. Enter the same password in both fields.",
        usernameTaken : 'That username is taken. Choose a different one.',
        // Deliberately the same for an unknown user and a wrong password.
        wrongCredentials :
            "That username and password don't match. Check them and try again."
    };

    // Fields with wording of their own, by field name. A field without a
    // `spaces` message only has to be non-empty: spaces are real characters
    // in a password. Every other field (content) gets the general wording.
    const BLANK_WORDING = {
        title : {empty : FIELD_MESSAGES.titleEmpty,
                 spaces : FIELD_MESSAGES.titleSpaces},
        username : {empty : FIELD_MESSAGES.usernameEmpty,
                    spaces : FIELD_MESSAGES.usernameSpaces},
        password : {empty : FIELD_MESSAGES.passwordEmpty},
        password2 : {empty : FIELD_MESSAGES.password2Empty}
    };
    const GENERAL_WORDING = {empty : FIELD_MESSAGES.empty,
                             spaces : FIELD_MESSAGES.spaces};

    // The message for the required field `name` when it is empty or only
    // whitespace, or '' when it's filled.
    function blankMessage(value, name) {
        const wording = BLANK_WORDING[name] || GENERAL_WORDING;
        if (typeof value !== 'string' || value === '') return wording.empty;
        if (wording.spaces && value.trim() === '') return wording.spaces;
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
