const r9 = (p) => ({ idle: `out/folio/r3-${p}idle.png`, attack: `out/folio/r3-${p}attack.png`, damaged: `out/folio/r3-${p}damaged.png` });
window.FIXES = (window.FIXES || []).concat([
  { name: 'Folio (axolotl)', stem: 'unlocks/folio', note: 'the picked axolotl: a rune-bolt volley from its gills, a wincing recoil', sets: [
    { label: 'A', idle: 'out/folio/r2-axolotl.png', attack: 'out/folio/r3-attack.png', damaged: 'out/folio/r3-damaged2.png' },
  ] },
  { name: 'Folio · Magnum Opus', stem: '../evolutions/folio-magnumOpus', note: 'stays Arcane: rune crown, bigger rune gills, gold markings', sets: [
    { label: 'A', ...r9('opus-') },
  ] },
  { name: 'Folio · Illuminated', stem: '../evolutions/folio-illuminated', note: 'Light graft: gilded cream-and-gold, sunburst gills', sets: [
    { label: 'A', ...r9('illum-') },
  ] },
  { name: 'Folio · Scrying Pool', stem: '../evolutions/folio-scryingPool', note: 'Water graft: deep aqua, a swirling scrying-water ring', sets: [
    { label: 'A', ...r9('scry-') },
  ] },
]);
