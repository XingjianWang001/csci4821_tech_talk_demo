// Screenshots of the 11 pages in docs/screenshots, taken against the fixed demo
// data, so a before and an after can be compared pixel for pixel.
//
//   npm run shots -- --out docs/screenshots/after
//   npm run shots -- --ref 678b518 --out docs/screenshots/before
//   npm run shots -- --demo colorize.0 --out <dir>    demo mode (all 0)
//
// --demo <state> shoots in demo mode with that slider state (the value of
// the demo cookie, see demo/skills.js); --only 01,06 shoots just those pages.
//
// With --ref, the app at that commit is checked out into a temporary git
// worktree (sharing this checkout's node_modules) and shot from there. Each
// run seeds a fresh temporary database and starts its own server on --port
// (default 4199), so it never touches data.db or a server already on 4131.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {chromium} = require('playwright');
const {DEMO_PASSWORD, seed} = require('./seed-demo');

const root = path.join(__dirname, '..');

// Seeded ids: question box 3 is the potluck one, with an edit, an anonymous
// comment and a reply, so it shows the most of the post page.
const POST = '/post/3';

// [file name, path, who is logged in]. Logged-in pages come straight after
// the login redirect where the original set did, so 06 shows the welcome flash.
const PAGES = [
    [ '01-home-guest', '/', null ],
    [ '02-post-detail-guest', POST, null ],
    [ '03-login', '/login', null ],
    [ '04-register', '/register', null ],
    [ '05-404', '/no-such-page', null ],
    [ '06-home-logged-in', 'after-login', 'demo_viewer' ],
    [ '07-post-detail-logged-in', POST, 'demo_viewer' ],
    [ '08-new-post', '/post/new', 'demo_viewer' ],
    [ '09-home-admin', '/', 'shiba_admin' ],
    [ '10-post-detail-admin', POST, 'shiba_admin' ],
    [ '11-edit-post-admin', `${POST}/edit`, 'shiba_admin' ],
];

function parseArgs(argv) {
    const args = {port : 4199, only : null};
    for (let i = 0; i < argv.length; i += 2) {
        const key = argv[i].replace(/^--/, '');
        if (![ 'ref', 'out', 'port', 'demo', 'only' ].includes(key) || argv[i + 1] === undefined) {
            throw new Error(`Unknown or incomplete option: ${argv[i]}`);
        }
        args[key] = argv[i + 1];
    }
    if (!args.out) throw new Error('--out <dir> is required');
    args.port = Number(args.port);
    if (args.only) args.only = args.only.split(',');
    return args;
}

function git(...args) {
    return execFileSync('git', args, {cwd : root, encoding : 'utf8'}).trim();
}

// A detached worktree at `ref`, with node_modules linked from this checkout.
function checkout(ref, tmp) {
    const dir = path.join(tmp, 'app');
    git('worktree', 'add', '--detach', dir, ref);
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'),
                   'junction');
    return dir;
}

async function startServer(appDir, dbPath, port) {
    const server = spawn(process.execPath, [ 'server.js' ], {
        cwd : appDir,
        env : {...process.env, DB_PATH : dbPath, PORT : String(port)},
        stdio : [ 'ignore', 'ignore', 'inherit' ]
    });
    const base = `http://localhost:${port}`;
    for (let tries = 0; tries < 50; tries++) {
        if (server.exitCode !== null) throw new Error('Server exited on startup');
        try {
            await fetch(base);
            return {server, base};
        } catch {
            await new Promise(resolve => setTimeout(resolve, 200));
        }
    }
    server.kill();
    throw new Error(`Server did not answer on ${base}`);
}

async function logIn(page, base, username) {
    await page.goto(`${base}/login`);
    await page.fill('input[name="username"]', username);
    await page.fill('input[name="password"]', DEMO_PASSWORD);
    await Promise.all([ page.waitForURL(`${base}/`), page.press('input[name="password"]', 'Enter') ]);
}

async function shoot(page, outDir, name) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
        path : path.join(outDir, `${name}.png`),
        fullPage : true,
        animations : 'disabled',
        caret : 'hide'
    });
    console.log(`  ${name}.png`);
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const outDir = path.resolve(root, args.out);
    fs.mkdirSync(outDir, {recursive : true});
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qbb-shots-'));
    const appDir = args.ref ? checkout(args.ref, tmp) : root;
    const dbPath = path.join(tmp, 'demo.db');
    await seed(dbPath);

    const {server, base} = await startServer(appDir, dbPath, args.port);
    const browser = await chromium.launch();
    try {
        console.log(`Shooting ${args.ref || 'working tree'}${args.demo !== undefined ? ` in demo mode (${args.demo})` : ''} into ${path.relative(root, outDir)}`);
        let context = null;
        let page = null;
        let user;
        const pages = PAGES.filter(([ name ]) =>
            !args.only || args.only.some((prefix) => name.startsWith(prefix)));
        for (const [ name, pagePath, who ] of pages) {
            if (!context || who !== user) {
                if (context) await context.close();
                context = await browser.newContext(
                    {viewport : {width : 1440, height : 900}, deviceScaleFactor : 2});
                if (args.demo !== undefined) {
                    await context.addCookies([ {name : 'demo', value : args.demo, url : base} ]);
                }
                page = await context.newPage();
                user = who;
                if (who) await logIn(page, base, who);
            }
            if (pagePath !== 'after-login') await page.goto(base + pagePath);
            await shoot(page, outDir, name);
        }
        if (context) await context.close();
    } finally {
        await browser.close();
        if (server.exitCode === null) {
            const exited = new Promise(resolve => server.once('exit', resolve));
            server.kill();
            await exited;
        }
        if (args.ref) {
            // Unlink the junction first so removing the worktree can never
            // reach into this checkout's real node_modules.
            fs.unlinkSync(path.join(appDir, 'node_modules'));
            git('worktree', 'remove', '--force', appDir);
        }
        fs.rmSync(tmp, {recursive : true, force : true});
    }
}

main().catch(err => {
    console.error(err.message);
    process.exit(1);
});
