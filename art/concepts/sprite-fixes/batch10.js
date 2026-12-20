const o10 = (id, f) => `out/${id}/${f}.png`;
window.FIXES = (window.FIXES || []).concat([
  { name: 'Widow', stem: 'Widow', note: 'the picked idle; a venom spit (A) or a fang lunge (B), each with its own recoil', sets: [
    { label: 'A', idle: o10('widow', 'r3-idle-a'), attack: o10('widow', 'r4-attack-a'), damaged: o10('widow', 'r4-damaged-a') },
    { label: 'B', idle: o10('widow', 'r3-idle-a'), attack: o10('widow', 'r4-attack-b'), damaged: o10('widow', 'r4-damaged-b') },
  ] },
  { name: 'Jinx', stem: 'unlocks/jinx', note: 'set A without the shards: a violet claw slash (A) or a small hex spark at the paw (B)', sets: [
    { label: 'A', idle: o10('jinx', 'r2-idle-b'), attack: o10('jinx', 'r4-attack-a'), damaged: o10('jinx', 'r2-damaged-b') },
    { label: 'B', idle: o10('jinx', 'r2-idle-b'), attack: o10('jinx', 'r4-attack-b'), damaged: o10('jinx', 'r2-damaged-b') },
  ] },
  { name: 'Rook', stem: 'unlocks/rook', note: 'set A with the robe closed over the leg and the shins hidden (by hand)', sets: [
    { label: 'A', idle: o10('rook', 'r4-idle-a'), attack: o10('rook', 'r4-attack-a'), damaged: o10('rook', 'r4-damaged-a') },
  ] },
]);
