const o8 = (id, f) => `out/${id}/${f}.png`;
window.FIXES = (window.FIXES || []).concat([
  { name: 'Raiju', stem: 'unlocks/raiju', note: 'set B with a stronger lunge: a bolt striking down in front (A) or a bolt fired from the paws (B)', sets: [
    { label: 'A', idle: o8('raiju', 'r2-idle-b'), attack: o8('raiju', 'r3-attack-a'), damaged: o8('raiju', 'r2-damaged-b') },
    { label: 'B', idle: o8('raiju', 'r2-idle-b'), attack: o8('raiju', 'r3-attack-b'), damaged: o8('raiju', 'r2-damaged-b') },
  ] },
  { name: 'Widow', stem: 'Widow', note: 'set A with a crisp symmetrical hourglass painted by hand on all three frames', sets: [
    { label: 'A', idle: o8('widow', 'r3-idle-a'), attack: o8('widow', 'r3-attack-a'), damaged: o8('widow', 'r3-damaged-a') },
  ] },
  { name: 'Jinx', stem: 'unlocks/jinx', note: 'set B, the cat itself pounces: a claw swipe with mirror shards (A) or a leap in a curse swirl (B)', sets: [
    { label: 'A', idle: o8('jinx', 'r2-idle-b'), attack: o8('jinx', 'r3-attack-a'), damaged: o8('jinx', 'r2-damaged-b') },
    { label: 'B', idle: o8('jinx', 'r2-idle-b'), attack: o8('jinx', 'r3-attack-b'), damaged: o8('jinx', 'r2-damaged-b') },
  ] },
  { name: 'Zenith', stem: 'zenith', note: 'set A with the halo level and centred over the head in the attack', sets: [
    { label: 'A', idle: o8('zenith', 'r2-idle-b'), attack: o8('zenith', 'r3-attack-b'), damaged: o8('zenith', 'r2-damaged-b') },
  ] },
  { name: 'Rook', stem: 'unlocks/rook', note: 'a clean pointed witch hat on all three frames', sets: [
    { label: 'A', idle: o8('rook', 'r3-idle-a'), attack: o8('rook', 'r3-attack-a'), damaged: o8('rook', 'r3-damaged-a') },
  ] },
  { name: 'Motley', stem: 'unlocks/motley', note: 'set B with a clean face: a white mask with dark eyes and a grin (A) or a black domino mask (B)', sets: [
    { label: 'A', idle: o8('motley', 'r3-idle-a'), attack: o8('motley', 'r3-attack-a2'), damaged: o8('motley', 'r3-damaged-a') },
    { label: 'B', idle: o8('motley', 'r3-idle-b'), attack: o8('motley', 'r3-attack-b'), damaged: o8('motley', 'r3-damaged-b') },
  ] },
  { name: 'Tinder', stem: 'unlocks/tinder', note: 'set A with a puckered blowing mouth and the flame leaving it (by hand)', sets: [
    { label: 'A', idle: o8('tinder', 'r3-idle-a'), attack: o8('tinder', 'attack-a'), damaged: o8('tinder', 'damaged-a') },
  ] },
  { name: 'Tusk', stem: 'unlocks/tusk', note: 'set B rearing over the ice spikes with all four legs visible', sets: [
    { label: 'A', attack: o8('tusk', 'r3-attack-a') },
  ] },
  { name: 'Ferra', stem: 'unlocks/ferra', note: "today's magnet; the attack keeps it in the same hand: a lunge (A) or a straight thrust (B)", sets: [
    { label: 'A', attack: o8('ferra', 'r3-attack-b') },
    { label: 'B', attack: o8('ferra', 'r3-attack-a') },
  ] },
  { name: 'Coil', stem: 'coil', note: 'the smile recentred on the face with the tongue in the middle (by hand)', sets: [
    { label: 'A', idle: o8('coil', 'r3-idle-a') },
  ] },
  { name: 'Kong', stem: 'unlocks/kong', note: 'set B with a dark stern mouth painted by hand', sets: [
    { label: 'A', idle: o8('kong', 'r3-idle-b'), attack: o8('kong', 'attack-a'), damaged: o8('kong', 'damaged-a') },
  ] },
]);
