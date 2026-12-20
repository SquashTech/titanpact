const b4 = (id, f) => `out/${id}/${f}.png`;
const full = (id, s = 'a') => ({ idle: b4(id, 'idle-' + s), attack: b4(id, 'attack-' + s), damaged: b4(id, 'damaged-' + s) });
window.FIXES = (window.FIXES || []).concat([
  { name: 'Gallant', stem: 'gallant', note: 'eyes redrawn by hand on all three frames, nothing else touched', sets: [
    { label: 'A', ...full('gallant') },
  ] },
  { name: 'Scallywag', stem: 'unlocks/scallywag', note: 'deep lunge thrust with a gleaming streak', sets: [
    { label: 'A', attack: b4('scallywag', 'attack-a') },
    { label: 'B', attack: b4('scallywag', 'attack-b') },
  ] },
  { name: 'Ferra', stem: 'unlocks/ferra', note: 'crisp red-and-silver U magnet; attack pulls a stream of shards and arcs', sets: [
    { label: 'A', ...full('ferra') },
    { label: 'B', idle: b4('ferra', 'idle-a'), attack: b4('ferra', 'attack-b'), damaged: b4('ferra', 'damaged-a') },
  ] },
  { name: 'Bellows', stem: 'steamcolossus', note: 'attack swings the sword in both hands; hurt keeps the one sword in his fist', sets: [
    { label: 'A', attack: b4('bellows', 'attack-a'), damaged: b4('bellows', 'damaged-a') },
    { label: 'B', attack: b4('bellows', 'attack-b'), damaged: b4('bellows', 'damaged-b') },
  ] },
  { name: 'Rex', stem: 'rex', note: 'fiercer eyes, more teeth, lower stance', sets: [
    { label: 'A', ...full('rex') },
  ] },
  { name: 'Patch', stem: 'unlocks/patch', note: 'eyes redrawn by hand: matching ovals, closed > < when hurt', sets: [
    { label: 'A', ...full('patch') },
  ] },
  { name: 'Ursa', stem: 'ursa', note: 'furrowed brow, fangs, claws out, bulkier', sets: [
    { label: 'A', ...full('ursa') },
  ] },
  { name: 'Coil', stem: 'coil', note: 'complete mouth line with a forked tongue; attack and hurt mouths were already whole', sets: [
    { label: 'A', idle: b4('coil', 'idle-a') },
  ] },
  { name: 'Kong', stem: 'unlocks/kong', note: 'lighter palette, a stern mouth, a roar, a grimace', sets: [
    { label: 'A', ...full('kong') },
  ] },
]);
