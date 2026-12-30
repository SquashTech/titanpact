# save-system.md — run saves that survive anything (BUILT, phases A–C)

> Drafted 2026-10-03 per user direction: "make sure run saves are rock solid and can even save
> mid-fight". Decisions D1–D5 below were made by the user the same day. Phases are ordered so each
> one ships alone.
> **All three phases are BUILT (2026-10-03).** §8 lists where the build departs from the plan below.

---

## 1. What a save is today

- One localStorage key, `titanpact.run`, holding `{ version, savedAt, checkpoint, run }`
  (`src/run/save.ts`, `SAVE_VERSION` = 20). `decodeSave` validates the run against a content
  index and refuses a file from any other version.
- **Two checkpoints only**: `SaveCheckpoint = 'map' | 'actIntro'`. App's autosave effect
  (`src/app/App.tsx`, "Autosave") writes when the screen is one of those two and at no other time.
- A node is advanced on **completion** (`advanceToNode` from `handleFightResolved`,
  `handleNodeContinue` and the item claim), never on selection. So a reload anywhere off the map
  falls back to the map save with that node still ahead. Nothing can be handed out twice, but a
  reload can **undo** and **re-roll**.
- Storage failure is swallowed (`writeSave`'s catch), and a full quota loses the save silently.

## 2. What a reload costs or buys today

| Reloaded on | Effect |
|---|---|
| A fight | Same enemies (`encounterSeedFor`). New fight seed (`openBattle(Math.random…)`), new AI picks (`ai.ts` defaults to `Math.random`), new item, potion and level rolls. A losing fight can be restarted. |
| **The post-fight chain** (level report, item who-screen, companion, Banner, Crucible, recruit, Pact Seal) | `handleFightResolved` already committed the win in memory, but none of those screens save. **The whole win is thrown away and the fight replays with fresh drops.** This is the worst of the problems. |
| The Guild Hall | Purchases are refunded and the stock re-rolls (`shop.ts` uses `Math.random`). Tavern reroll gold comes back. |
| An event | A different event is rolled (`rollRunEvent` at node select), so gambles can be retried. |
| Boon, Crucible, Purse | Offers roll in a screen's `useState` (`pickBoonOffers`, `rollClassOffers`, `rollGoldRange`), so they re-roll on every mount. **Persisting the screen alone would not fix these.** |
| Fight Save & Quit | Goes to the title, and the fight replays by design. |

## 3. Decisions (user, 2026-10-03)

- **D1 — a mid-fight reload may re-declare the round, but the enemy's choices are fixed.** The
  dice already come from `CombatState.rngState`, and the AI's picks get seeded too (§5). A reload
  faces the same enemy moves; only the player's own choices can change.
- **D2 — rolls lock in on save.** A reload shows the same Boons, Classes, shop stock, event and
  purse, and keeps what was already bought. The free reroll ends.
- **D3 (follows from D2)** — the Guild Hall's visit counters (Scrolls and Revives bought, rerolls,
  gear sold) are restored with the screen.
- **D4 — an update never deletes a run.** A save from the previous version is read by a narrow
  reader that recovers its last map checkpoint, when the full decode refuses it.
- **D5 — Save & Quit from a fight resumes the fight** at its last command phase (user, 2026-10-03:
  critical). The note beside it (`FightScreen.tsx`) says so.

## 4. Phase A — a save on every screen (`SAVE_VERSION` 21)

1. **`src/run/resume.ts`** (new; `src/run` so the node tests can reach it):
   - Move App's `Screen` union here as `RunScreen`; App re-exports it.
   - Add `ResumePayload = { screen: RunScreen; combat?: CombatSnapshot }`.
   - Add `encodeResume`, plus `decodeResume(raw, index, run): ResumePayload | null`. It validates
     every kind recursively: node ids against `run.map`, hero, move and item ids against the
     index, `RosterEntry` fields through the existing roster decoder, and a depth cap on `next`.
     It returns null on any failure and never throws.
   - Add `isResumable(kind)` as an allow-list. It excludes `title`, the dev and sandbox kinds, and
     the run's end screens.
2. **Make every roll stable before it is persisted**, or a resume re-rolls anyway:
   - `fight.equipmentReward` (a catalog object) becomes `equipmentRewardId`.
   - Boon offers, Crucible offers and the purse amount are rolled in App when the screen is
     created and carried on the screen variant, not in a `useState`.
   - The Mentor's lesson is stored on the screen, the way the Tutor's already is.
3. **`src/run/save.ts`**:
   - The file becomes `{ version, savedAt, run, resume?, fallback: { run, checkpoint } }`.
     `fallback` is the last map or actIntro state, always written.
   - `decodeSave` returns `{ save, resume: ResumePayload | null }`. A bad resume degrades to the
     fallback pair and never to "unreadable".
   - The content index gains the enemy and Titan-eye ids, since `fight.encounter.run` holds an
     enemy roster.
   - **The D4 reader**: `decodeLegacyV20` restores the map checkpoint from a v20 file.
4. **`src/app/App.tsx`**:
   - The autosave effect writes on every resumable screen change.
   - Continue restores `resume.screen`, else `{ kind: fallback.checkpoint }`.
   - The "costs the fight" comment goes, and the reload-on-new-build gate widens to any screen
     except a fight or the Guild Hall.

## 5. Phase B — mid-fight resume

1. `CombatSnapshot = { state: CombatState; seed; usedConsumables; leadsPending; leadPicks; mvpLedger }`.
   - `CombatState` is plain JSON already: records, arrays, numbers, and a uint32 `rngState`.
   - The MVP ledger is kept as a running accumulator rather than the whole event log, to keep
     the save small.
   - The decoder checks combatant heroIds against the index, active and bench ids against
     `combatants`, and integer HP.
2. **Lift what must survive** out of FightScreen's local state: `combat`, `usedConsumables`,
   lead picks, the opening seed, and the MVP ledger. Everything else resets on resume:
   - In-progress declarations (`pending`, `selecting`, `pivoting`, `actionStep`,
     `replacementPick`) start empty.
   - Playback (`log`, `beat*`, `displayState`, fx) does not exist yet on resume. The board opens
     idle, with no intro.
3. FightScreen takes `initialSnapshot?` and calls `onCommandPhase(snapshot)` at four points:
   when playback ends and the board waits for declarations, after the lead pick, after a forced
   replacement, and after a potion (potions are irreversible).
4. **Seed the AI (D1)**: `aiContext.random` is derived from `(state.seed, round, combatantId)`,
   the same way the metamorphic faces are, so re-declaring after a reload meets the same enemy
   picks.

## 6. Phase C — durability (`src/app/saveStorage.ts`, pure parts in `src/run/saveEnvelope.ts`)

1. **Atomic swap**:
   - Write `titanpact.run.next` as `{ payload, checksum }` (FNV-1a), read it back and verify it.
   - Copy the current main key to `titanpact.run.bak`, write the main key, then remove `.next`.
   - On read, try main, then `.next`, then `.bak`, taking the first whose checksum and decode
     pass. The title says when a backup was used.
2. **Quota**: on `QuotaExceededError`, drop `.bak` and retry once. If that fails, write the
   fallback-only save and show a warning, where today the failure is silent.
3. **iOS eviction** (`polish-handoff.md` §4):
   - Call `navigator.storage.persist()` once at the first run start, if the browser has it.
   - Mirror every write to IndexedDB, asynchronously. Boot reads IndexedDB when localStorage is
     empty.
   - Write on `pagehide` and `visibilitychange` too.
   - All of it sits behind one `SaveBackend` interface, so Capacitor Preferences or a cloud save
     can plug in later without touching the format.

## 7. Tests

- `test/resume.test.ts`:
  - Every resumable kind round-trips, including nested `next` chains.
  - Bad node or item ids return null and the save falls back.
  - Dev kinds are refused.
- `test/save.test.ts`:
  - The v21 file, and a file without a resume payload.
  - The v20 legacy reader (D4).
  - The enemy-id index.
- `test/combatSnapshot.test.ts`:
  - A JSON round-trip of a mid-fight `CombatState` resolves the next round identically, given
    the same actions.
  - The seeded AI declares the same actions across a reload.
- `test/saveEnvelope.test.ts`:
  - The checksum.
  - The order of fallbacks on read.
  - The quota fallback.

## 8. As built (2026-10-03)

- **Settled screens.** More screens granted twice on a reload than §2 listed. The Scrolls, the Mana
  Well, the Shrine, the Forge, the Ley Line, the Boon, the Mentor and Tutor, events, the item
  who-screen, the Banner and the Crucible all granted through `onRunChange` and kept their "done"
  flag in component state. One rule covers them: App wraps their `onRunChange`
  (`settlingRunChange`), which marks the screen `settled` as the grant lands, and `resumeTarget`
  (`run/resume.ts`) goes past a settled screen. A node is walked; a chain link opens its `next`.
  **The cost:** a reload after a grant loses that screen's reveal. It also loses a replace-or-decline
  question still open at the move cap on the Mentor, the Tutor, a Gem node's or the shop's
  Evolution overflow, or a curse's Turn. The offer was already spent, so nothing is granted twice.
  The level report is the exception: it keeps its open question (below), because a reload there
  declined a hero's signature for good (2026-10-16).
- **Multi-step screens keep their progress on the App screen:**
  - the Scrolls' pips left and heroes paid (`progress`);
  - the heroes on the level report that took an entry (`taken`), and the replace-or-decline still
    open at the cap — an offer, the signature or an Evolution's overflow (`asking`);
  - the contracts signed (`claimedRosterIds`).
- **Rolls lock in (D2) off a seed on the screen.** That covers the purse, the Item Cache, the Boon,
  the Crucible, the Mentor and Tutor (seeded by hero), an event's contents and its gamble, and a
  level-up offer (seeded by hero and entry). Some catalog rolls draw their randomness several calls
  deep; those run under `withSeededRandom` (`view/shared/seededRandom.ts`) rather than threading a
  `random` through them.
- **The file.** `fallbackRun` is written only when the save is off a checkpoint, so a map save holds
  one run, not two. When `run` fails to decode and `fallbackRun` passes, the save loads as the
  fallback. The v20 reader is `LEGACY_VERSIONS` in `run/save.ts`. RunState did not change, so a v20
  file decodes whole and only its checkpoint is used.
- **The fight.** `CombatSnapshot` is `{ state, usedConsumables, leadsPending, mvpTally }`, and the
  opening seed is `state.seed`. The MVP ledger became a running tally (`tallyMvpEvents`); a test pins
  it to the whole-stream reader. A board that fails its checks costs the board, not the fight, which
  opens fresh. The enemy declares off `derivedRandom(state, id, 'ai')` (`engine/state.ts`).
- **Storage.** The envelope is `tp1:<fnv1a>:<json>`, and a bare-JSON file from before it is read
  unchecked. A full quota drops the backup first, then the screen, and keeps the checkpoint. The
  title also says when a backup was used.
- **A save that fails is said once, in the run** (`SaveTroubleBanner`), the way console games do
  it: a banner over the current screen the first time a write is refused or cut back to the
  checkpoint, never blocking play. While it lasts, the map's menu key wears a mark and the map and
  fight menus say why; the next write that lands clears both. No early "storage almost full"
  warning — the save is a few KB, and the browser's quota, not the device, is what fills.
- **Tests** live in one file, `test/resume.test.ts`, rather than the four §7 names.

## 9. The campaign save (BUILT 2026-12-30)

A campaign is many hours, so losing one is far worse than losing a run. Until this date it was one
plain `setItem` of `twofold.campaign`: a save that would not decode loaded as "no save", the opening
played, and picking a starter overwrote it.

The rules are in `src/run/campaignStore.ts`, over any key-value storage; `src/app/campaignStorage.ts`
binds them to the browser, and `src/app/saveMirror.ts` is the IndexedDB half both saves share.

- **The file** is the run save's envelope (`tp1:<checksum>:<json>`) around the same JSON as before,
  plus `savedAt`. A bare-JSON save from before it loads unchanged. `savedAt` always climbs, even when
  the device's clock goes back.
- **The copies.** `.next` is the write in progress, `.bak` the backup, and IndexedDB holds a mirror
  of every write. A load reads all four and takes the **newest that decodes**.
- **The backup is a save that decoded**, refreshed at most once a minute (`BACKUP_EVERY_MS`), where
  the run's is simply the write before. `.next` already covers a torn write; the backup is there for
  a state the game wrote and cannot read back, which would reach a per-write backup one save later.
- **An unreadable save is never overwritten without a copy.** The first write of a session moves a
  copy of anything unreadable to `.unreadable.1`, `.2` and so on. With no room for that copy, the
  write is refused and only the mirror is written.
- **When nothing decodes, the player is told** (`UnreadableSave.tsx`): *Try again*, or *Start a new
  game* on two taps. Nothing is written until a new starter is picked.
- **Full or unavailable localStorage.** The save is replaced in place without its second copy, then
  the backup gives up its room, then the mirror carries it alone. Only when both stores refuse does
  the banner appear, with a dot on the camp's menu key until a write lands. A refused write is tried
  again on the next change and as the page is hidden.
- **Erasing** waits for the mirror to empty before the reload, or the mirror would bring the save back.
- The browser is asked to keep the storage (`persistStorage`) on a session's first write.

Not covered: a copy in `.unreadable` is kept but nothing in the game offers it back yet; two tabs
open at once still overwrite each other, the last write winning; and clearing the site's data, or
losing the phone, takes every copy. §10 is the answer to the last.

Tests: `test/campaignStore.test.ts`.

## 10. Moving a save between devices (PROPOSED, nothing built)

**Recommended: a save file, exported and imported from the camp's Options.** Monster Sanctuary and
most PC games leave the save as a file the player can copy; this is that, for a phone.

1. **Export** hands `twofold-save-<date>.txt`, the envelope exactly as stored, to the share sheet
   (`navigator.share` with a file), or downloads it where there is none. The player sends it to
   themselves however they like. A full roster of 97 heroes is about 85 KB, too long for a typed
   code or a QR code.
2. **Import** picks the file, checks the envelope and decodes it, then shows both campaigns side by
   side (chapter, heroes, playtime or date) and asks which to keep. The one replaced goes to an
   `.unreadable`-style kept copy, so a wrong tap can be undone.
3. A file from a newer build is refused with "update the game first".

It needs no server, no account and no privacy policy, works offline, and doubles as the player's own
backup and as the way a playtester sends in a broken save. About a day's work, since the format and
the checks exist.

**Considered:**
- **A transfer code** (Pokémon and most mobile games: a short code, good for a day). The nicest to
  use, but needs a server holding saves. Supabase is already a dependency, so this is the natural
  second step.
- **Cloud saves** through iCloud and Google Play, once the game ships in the stores. Automatic, but
  never crosses between an iPhone and an Android phone.

**Open for the designer:**
- Does a transfer copy the campaign or move it? A file can only copy. With nothing to buy and no
  ranking, copying looks harmless.
- Should the file be readable and so editable? The checksum stops accidents, not cheating.
- Should *Your save won't open* offer Export too, so a playtester can send the save in? Recommended.
- Should the kept unreadable copies be offered back once a later build can read them?
