// Fixed demo data for the tech talk and for screenshots. Every run builds the
// same accounts, question boxes, comments and replies with the same ids and
// timestamps, so screenshots of the baseline and of the current app can be
// compared pixel for pixel.
//
//   npm run seed:demo                 writes demo.db next to server.js
//   node scripts/seed-demo.js my.db   writes my.db instead
//
// The target file is deleted and rebuilt. It refuses to touch data.db, which
// holds real local data. Every account's password is DEMO_PASSWORD.
const fs = require('fs');
const path = require('path');
const {DatabaseSync} = require('node:sqlite');
const bcrypt = require('bcrypt');

const DEMO_PASSWORD = 'shiba-demo';

const root = path.join(__dirname, '..');

const accounts = [
    {id : 1, username : 'shiba_admin', isAdmin : 1, created_at : '2026-11-18 09:00:00'},
    {id : 2, username : 'demo_viewer', isAdmin : 0, created_at : '2026-11-19 10:30:00'},
    {id : 3, username : 'devon', isAdmin : 0, created_at : '2026-11-19 14:05:00'},
    {id : 4, username : 'maya', isAdmin : 0, created_at : '2026-11-19 18:20:00'},
    {id : 5, username : 'ren', isAdmin : 0, created_at : '2026-11-20 08:45:00'},
];

// Oldest first. Ten fit on the first page, so the last three land on page 2.
const posts = [
    {
        id : 1,
        author : 'maya',
        created_at : '2026-11-20 09:00:00',
        title : 'What is a small habit that stuck?',
        content : 'I started putting my keys in the same bowl every evening. ' +
                  'It sounds tiny, but my mornings are calmer now.'
    },
    {
        id : 2,
        author : 'shiba_admin',
        created_at : '2026-11-20 16:00:00',
        title : 'What should we ask each other next?',
        content : 'This blog works best when the questions are ones you would ' +
                  'ask a friend. Post the one that has been on your mind.'
    },
    {
        id : 3,
        author : 'demo_viewer',
        created_at : '2026-11-21 02:00:00',
        updated_at : '2026-11-22 07:00:00',
        title : 'What would you bring to a weekend potluck?',
        content : 'I have been learning to make scallion pancakes. They travel ' +
                  'well and always disappear before I can get seconds. Tell me ' +
                  'what you would bring, especially if it is easy to share.'
    },
    {
        id : 4,
        author : 'ren',
        created_at : '2026-11-21 07:00:00',
        title : 'Is there a book you keep lending out?',
        content : 'I love hearing why a friend thinks a story is worth passing ' +
                  'on. The margins and notes can make each copy feel like its ' +
                  'own conversation.'
    },
    {
        id : 5,
        author : 'maya',
        created_at : '2026-11-21 12:00:00',
        title : 'What makes you feel at home in a new place?',
        content : 'For me it is finding one place where I can walk in without ' +
                  'looking at a map. A library or a corner shop usually gets me ' +
                  'there first.'
    },
    {
        id : 6,
        author : 'devon',
        created_at : '2026-11-21 17:00:00',
        title : 'What is worth fixing instead of replacing?',
        content : 'I repaired the zipper on a backpack this week. A little ' +
                  'practice turned something I nearly threw away into my ' +
                  'favorite bag again.'
    },
    {
        id : 7,
        author : 'ren',
        created_at : '2026-11-21 22:00:00',
        title : 'How do you make time for a side project?',
        content : 'I keep a list of tasks small enough to finish before dinner. ' +
                  'That makes it easier to start on days when I have only a ' +
                  'little time.'
    },
    {
        id : 8,
        author : 'maya',
        created_at : '2026-11-22 03:00:00',
        title : 'What would you show a visitor first?',
        content : 'My favorite stop is a trail that starts behind the train ' +
                  'station. It takes twenty minutes to reach the overlook, and ' +
                  'in the evening you can see the lights come on across town.'
    },
    {
        id : 9,
        author : 'devon',
        created_at : '2026-11-22 08:00:00',
        title : 'What did you learn from making something by hand?',
        content : 'The first version of anything I make is usually a way to ' +
                  'learn what the second one needs. A crooked shelf made that ' +
                  'lesson hard to forget.'
    },
    {
        id : 10,
        author : 'ren',
        created_at : '2026-11-22 13:00:00',
        title : 'What helps you remember a new name?',
        content : 'I try to say it back to the person in conversation. Writing a ' +
                  'note later sometimes helps when I am meeting a whole group at ' +
                  'once.'
    },
    {
        id : 11,
        author : 'maya',
        created_at : '2026-11-22 18:00:00',
        title : 'Where do you look for a change of scenery?',
        content : 'Last weekend I spent a few hours in a neighborhood I usually ' +
                  'only cross on the bus. I found a book exchange and a cafe ' +
                  'with a courtyard.'
    },
    {
        id : 12,
        author : 'devon',
        created_at : '2026-11-22 23:00:00',
        title : 'What is easier to learn with a friend?',
        content : 'A friend and I are learning how to make bread. We have very ' +
                  'different instincts, which makes it easier to see what we are ' +
                  'each assuming.'
    },
    {
        id : 13,
        author : 'ren',
        created_at : '2026-11-23 04:00:00',
        title : 'What makes a conversation worth returning to?',
        content : 'I like when someone asks a follow-up that changes how I think ' +
                  'about the original question. It gives me a reason to come back ' +
                  'and hear what others noticed.'
    },
];

const comments = [
    {
        id : 1,
        post : 1,
        author : 'devon',
        created_at : '2026-11-20 11:15:00',
        content : 'Filling the kettle the night before. Coffee is ready two ' +
                  'minutes sooner and I never forget it.'
    },
    {
        id : 2,
        post : 10,
        author : 'maya',
        created_at : '2026-11-22 15:40:00',
        content : 'I tie it to something they told me. If someone mentions they ' +
                  'bike to work, I picture them on a bike when I say their name.'
    },
    {
        id : 3,
        post : 3,
        author : 'devon',
        created_at : '2026-11-23 09:12:00',
        content : 'I would bring my aunt’s lemon bars. They take one bowl, ' +
                  'and a little sea salt on top makes them even better.'
    },
    {
        id : 4,
        post : 3,
        author : 'ren',
        anonymous : 1,
        created_at : '2026-11-23 11:34:00',
        content : 'A big tray of roasted vegetables goes farther than I expect. ' +
                  'I bring sauce in a separate jar so everyone can try it.'
    },
    {
        id : 5,
        post : 3,
        author : 'demo_viewer',
        created_at : '2026-11-24 03:45:00',
        content : 'Something warm is always welcome. I am going to try making ' +
                  'the pancakes ahead and crisping them again before we eat.'
    },
];

const replies = [
    {
        id : 1,
        comment : 3,
        author : 'demo_viewer',
        created_at : '2026-11-25 05:16:00',
        content : 'Sea salt sounds right. I will try that with the next batch.'
    },
];

// Deletes `target` and rebuilds it with the demo data.
async function seed(target) {
    if (path.basename(target) === 'data.db') {
        throw new Error('Refusing to overwrite data.db. Pick another file name.');
    }
    fs.rmSync(target, {force : true});
    const db = new DatabaseSync(target);
    db.exec('PRAGMA foreign_keys = ON');
    db.exec(fs.readFileSync(path.join(root, 'schema.sql'), 'utf8'));

    const ids = {};
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const addAccount = db.prepare(
        'INSERT INTO tbl_accounts (id, username, password, isAdmin, created_at) ' +
        'VALUES (?, ?, ?, ?, ?)');
    for (const a of accounts) {
        addAccount.run(a.id, a.username, hash, a.isAdmin, a.created_at);
        ids[a.username] = a.id;
    }

    const addPost = db.prepare(
        'INSERT INTO tbl_posts (id, author_id, title, content, created_at, updated_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?)');
    for (const p of posts) {
        addPost.run(p.id, ids[p.author], p.title, p.content, p.created_at,
                    p.updated_at || null);
    }

    const addComment = db.prepare(
        'INSERT INTO tbl_comments (id, post_id, user_id, is_anonymous, content, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?)');
    for (const c of comments) {
        addComment.run(c.id, c.post, ids[c.author], c.anonymous || 0, c.content,
                       c.created_at);
    }

    const addReply = db.prepare(
        'INSERT INTO tbl_replies (id, comment_id, user_id, is_anonymous, content, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?)');
    for (const r of replies) {
        addReply.run(r.id, r.comment, ids[r.author], r.anonymous || 0, r.content,
                     r.created_at);
    }

    db.close();
}

module.exports = {DEMO_PASSWORD, seed};

if (require.main === module) {
    const target = path.resolve(root, process.argv[2] || 'demo.db');
    seed(target).then(() => {
        console.log(`Seeded ${path.relative(root, target)}: ${accounts.length} accounts, ` +
                    `${posts.length} question boxes, ${comments.length} comments, ` +
                    `${replies.length} reply. Every password is "${DEMO_PASSWORD}".`);
    }).catch(err => {
        console.error(err);
        process.exit(1);
    });
}
