// Compares two folders of screenshots pixel by pixel.
//
//   node scripts/diff-shots.js <expected-dir> <actual-dir> [--out <diff-dir>]
//
// Prints each file's share of differing pixels and writes a diff image (red
// where they differ) for every file that isn't identical. Exits 1 if any
// file differs or is missing. A pixel differs when any channel is off by
// more than 2, so anti-aliasing noise from re-encoding doesn't count.
const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const TOLERANCE = 2;

async function compare(page, expectedFile, actualFile) {
    const toUrl = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
    return page.evaluate(async ({a, b, tolerance}) => {
        const load = (src) => new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
        const [ ia, ib ] = await Promise.all([ load(a), load(b) ]);
        const w = Math.max(ia.width, ib.width);
        const h = Math.max(ia.height, ib.height);
        const pixels = (img) => {
            const c = new OffscreenCanvas(w, h);
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, w, h).data;
        };
        const pa = pixels(ia);
        const pb = pixels(ib);
        const out = new OffscreenCanvas(w, h);
        const octx = out.getContext('2d');
        const diff = octx.createImageData(w, h);
        let count = 0;
        for (let i = 0; i < pa.length; i += 4) {
            const off = Math.abs(pa[i] - pb[i]) > tolerance ||
                        Math.abs(pa[i + 1] - pb[i + 1]) > tolerance ||
                        Math.abs(pa[i + 2] - pb[i + 2]) > tolerance ||
                        Math.abs(pa[i + 3] - pb[i + 3]) > tolerance;
            if (off) {
                count++;
                diff.data.set([ 255, 0, 0, 255 ], i);
            } else {
                // A faded copy of the expected image, for context.
                const g = (pa[i] + pa[i + 1] + pa[i + 2]) / 3;
                diff.data.set([ g, g, g, 60 ], i);
            }
        }
        octx.putImageData(diff, 0, 0);
        const blob = await out.convertToBlob({type : 'image/png'});
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
            bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        return {
            count,
            total : w * h,
            sizes : [ `${ia.width}x${ia.height}`, `${ib.width}x${ib.height}` ],
            png : count ? btoa(bin) : null,
        };
    }, {a : toUrl(expectedFile), b : toUrl(actualFile), tolerance : TOLERANCE});
}

async function main() {
    const args = process.argv.slice(2);
    const outAt = args.indexOf('--out');
    const outDir = outAt === -1 ? null : args.splice(outAt, 2)[1];
    const [ expectedDir, actualDir ] = args;
    if (!expectedDir || !actualDir) {
        throw new Error('Usage: diff-shots.js <expected-dir> <actual-dir> [--out <dir>]');
    }
    if (outDir) fs.mkdirSync(outDir, {recursive : true});
    const browser = await chromium.launch();
    const page = await browser.newPage();
    let failed = false;
    try {
        for (const name of fs.readdirSync(actualDir).filter((f) => f.endsWith('.png')).sort()) {
            const expected = path.join(expectedDir, name);
            if (!fs.existsSync(expected)) {
                console.log(`  MISSING  ${name}`);
                failed = true;
                continue;
            }
            const r = await compare(page, expected, path.join(actualDir, name));
            const share = (100 * r.count / r.total).toFixed(3);
            const sizeNote = r.sizes[0] === r.sizes[1] ? '' : `  size ${r.sizes[0]} vs ${r.sizes[1]}`;
            console.log(`  ${r.count ? 'DIFF' : 'same'}  ${name}  ${share}%${sizeNote}`);
            if (r.count) {
                failed = true;
                if (outDir) fs.writeFileSync(path.join(outDir, name), Buffer.from(r.png, 'base64'));
            }
        }
    } finally {
        await browser.close();
    }
    process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
