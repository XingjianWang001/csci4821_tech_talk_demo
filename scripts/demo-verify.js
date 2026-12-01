// Checks the skill slider demo against both ends (ADR 0001):
//   demo mode, every slider at 0   == docs/screenshots/before (dev@678b518)
//   demo mode, every slider at 100 == docs/screenshots/after  (the app)
//   the app outside demo mode      == docs/screenshots/after
// Shoots the 11 pages each way into a temporary folder, compares them
// pixel by pixel, and writes diff images for anything that differs.
//
//   npm run demo:verify
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const skills = require('../demo/skills');

const root = path.join(__dirname, '..');
const at = (t) => skills.serialize(Object.fromEntries(skills.SKILLS.map((s) => [ s.id, t ])));
const RUNS = [
    {name : 'all-0', demo : at(0), expected : 'docs/screenshots/before'},
    {name : 'all-100', demo : at(100), expected : 'docs/screenshots/after'},
    {name : 'app', demo : null, expected : 'docs/screenshots/after'},
];

function node(script, args) {
    const r = spawnSync(process.execPath, [ path.join(__dirname, script), ...args ],
                        {cwd : root, stdio : 'inherit'});
    return r.status === 0;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qbb-verify-'));
let ok = true;
for (const run of RUNS) {
    const out = path.join(tmp, run.name);
    const args = [ '--out', out ];
    if (run.demo) args.push('--demo', run.demo);
    if (!node('shoot.js', args)) {
        ok = false;
        continue;
    }
    console.log(`Comparing ${run.name} with ${run.expected}`);
    if (!node('diff-shots.js', [ path.join(root, run.expected), out, '--out', path.join(tmp, `${run.name}-diff`) ])) {
        ok = false;
    }
}
console.log(ok ? 'All pages match.' : `Some pages differ. Shots and diffs are in ${tmp}`);
if (ok) fs.rmSync(tmp, {recursive : true, force : true});
process.exitCode = ok ? 0 : 1;
