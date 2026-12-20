// Contact sheet of every sticker item (node sheet.cjs) -> sheet.html, images inlined.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const names = fs.readFileSync(path.join(here, 'jobs.txt'), 'utf8').trim().split(/\r?\n/).map((l) => l.split(' ')[0]);
const cells = names
  .map((n) => {
    const p = path.join(here, n + '.png');
    const src = fs.existsSync(p) ? 'data:image/png;base64,' + fs.readFileSync(p).toString('base64') : '';
    return `<figure><img src="${src}"><figcaption>${n}</figcaption></figure>`;
  })
  .join('');
fs.writeFileSync(
  path.join(here, 'sheet.html'),
  `<!doctype html><meta charset="utf-8"><title>Sticker items</title><style>body{margin:0;padding:12px;background:#f3e2b8;font:8px system-ui}div{display:grid;grid-template-columns:repeat(8,72px);gap:6px}figure{margin:0;text-align:center;background:#fffaf0;border:2px solid #2b2340;border-radius:10px;padding:4px}img{width:64px;height:64px;image-rendering:pixelated}figcaption{font-weight:700}</style><div>${cells}</div>`
);
console.log(names.length);
