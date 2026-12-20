# Sprite fixes (2026-11-28)

`now.html` shows the current frames; `compare.html` shows them beside candidates.
Each batch writes `batchN.js`:

```js
window.FIXES = (window.FIXES || []).concat([
  { name: 'Cinder', stem: 'cinder', note: '…', sets: [
    { label: 'A', attack: 'out/cinder/attack-a.png' },            // a frame left out = keep today's
    { label: 'B', idle: 'out/cinder/idle-b.png', attack: '…', damaged: '…' },
  ] },
]);
```

Paths are relative to this folder. Candidates live in `out/<stem-without-folder>/`.
