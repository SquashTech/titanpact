const r6 = (id, i, a, d) => ({ idle: `out/${id}/r2-idle-${i}.png`, attack: `out/${id}/r2-attack-${a}.png`, damaged: `out/${id}/r2-damaged-${d}.png` });
window.FIXES = (window.FIXES || []).concat([
  { name: 'Zenith', stem: 'zenith', note: 'concept A cleaned: no floating stars (A) or two crisp ones (B); one clean star beam, a clean recoil', sets: [
    { label: 'A', ...r6('zenith', 'b', 'b', 'b') },
    { label: 'B', ...r6('zenith', 'a', 'a', 'a') },
  ] },
  { name: 'Rook', stem: 'unlocks/rook', note: 'one large clear raven on her hand; two ravens launched in the attack', sets: [
    { label: 'A', ...r6('rook', 'b', 'b', 'b') },
  ] },
  { name: 'Revenant', stem: 'starters/revenant', note: 'ghostly armoured knight, sword gripped: drawn fresh and clean (A) or glowing and wispier (B)', sets: [
    { label: 'A', ...r6('revenant', 'b', 'b2', 'b') },
    { label: 'B', ...r6('revenant', 'a', 'a2', 'a') },
  ] },
  { name: 'Motley', stem: 'unlocks/motley', note: 'clean jester: purple-and-gold with a marotte (A) or masked teal-and-red with cards (B)', sets: [
    { label: 'A', ...r6('motley', 'a', 'a', 'a2') },
    { label: 'B', ...r6('motley', 'b', 'b', 'b') },
  ] },
]);
