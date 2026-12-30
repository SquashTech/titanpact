# Telemetry — playtest data

Friends-only for now (2026-10-09, per user direction). Two Supabase tables: `campaign_events`, a row
an event, for the campaign (2026-12-30), and `runs`, a row a run, for the shelved roguelike
(Gauntlet and Trials are not recorded). Nothing personal is collected: a player is a random id made
on first launch and kept in localStorage.

## The campaign

A campaign has no end to wait for, so it is written down as it happens. Every row holds `player_id`,
`campaign_id` (a random id made for each save), `seq` (1, 2, 3… so a missing row shows), `build`,
`at`, `kind`, and where things stood:

- `chapter` (the dungeon's id), `chapter_no` (its number in this player's own order, from 1) and
  `area` (a map's area, or a trail's rank). All empty at camp; `area` is empty for a Reader.
- `play_ms`: foreground time in the campaign so far. `area_ms`: the part of it spent in this area.
- `chapters_cleared`: chapters with at least their first Guardian beaten.
- `party`: the heroes in the party and their levels. For a fight, as they went in.
- `data`: what is particular to the kind.

| kind | when | `data` |
|---|---|---|
| `start` | a campaign first seen | `starter`, `fresh` (false: begun before it was being recorded, so its early hours are missing) |
| `fight` | a fight's result, or *Give up* in its menu | `fight`, `id`, `outcome` (`win` / `loss` / `giveUp`), `rounds`, `kos`, `recommendedLevel`, `foeLevel`, `foes`, `repeat` (the area's Guardian had already fallen) |
| `clear` | a Guardian beaten | `count` (1 is the first clear), `recommendedLevel` |
| `gate` | the party stops at an element roadblock, each time | `id`, `element`, `needs` (its level, 0 for none), `has` (their best hero of it), `verdict` (`weak` / `missing` / `able`) |
| `gateOpened` | a roadblock opened | `id`, `element`, `needs`, `has` |
| `leave` | the app put away or closed | `screen`, and mid-fight `fight`, `id`, `round` |

`fight` is one of `guardian`, `reader`, `quill`, `nest`, `doodles`, `elite`, `rescue`, `pair`, `tutorial`,
`practice`. `recommendedLevel` is the level its area recommends; for a Reader or Quill, the level the
team stands at. A roadblock that opens by itself with its area is not recorded.

**Where a player stopped** is their campaign's last row, nearly always a `leave`. **A chapter's time**
is `play_ms` between one first clear and the next, camp and Readers included; `area_ms` is the walk alone.

Not caught: a fight won or lost whose result screen is closed before its button is pressed. The game
doesn't save that result either, and the fight is met again.

**Only a deployed build records a campaign.** A dev server never does.

## What a run holds

`player_id`, `run_id`, `build` (the commit the deployed build came from, `dev` locally),
`outcome` (`win` / `loss` / `abandoned`), `cycle`, `act_reached`, `encounters_won`, `duration_ms`
(foreground playtime, the Records screen's figure), `location_ids`, `drafted` (the four drafted),
`roster` (the end roster: hero, level, path, curse), `companion_type`, and `fights` — one entry
per fight: act, node kind, outcome, rounds, the player's KOs at the end, the roster with levels,
and the enemy hero ids.

**Abandoned** is a run whose log was still open when the next pact was sealed; it carries its
fights but no end roster.

## How it moves

The rules know nothing of any of this. `src/app/useCampaignTelemetry.ts` watches the campaign's
screens: it compares each state with the one before, keeps the clock, and is told only of a fight's
end. `src/app/campaignRecords.ts` builds the rows, `src/app/outbox.ts` holds them, and both are
tested (`test/campaignTelemetry.test.ts`). A record that can't be made is dropped, never the game.

`src/app/telemetry.ts` has the keys and the roguelike's side. The run's fight log lives in localStorage beside the save, so a reload
keeps it. A finished run goes into an outbox (cap 50) and leaves only once Supabase accepts it,
so offline play sends on the next title screen or when the device comes back online. A bad key
or a missing table holds the rows rather than losing them. The campaign has an outbox of its own (cap
600 rows, the oldest dropped past it), sent as each event lands.

Blank `SUPABASE_URL` / `SUPABASE_ANON_KEY` at the top of that file = telemetry off.

## Setup (once)

1. Create a free project at supabase.com.
2. SQL editor → paste `scripts/telemetry/schema.sql` → Run.
   **After a change to that file, run it again**: it only adds what is missing. The campaign's table
   was added 2026-12-30, and rows wait on players' devices until it exists.
3. Project Settings → API: copy the **Project URL** and the **anon public** key into the two
   constants in `src/app/telemetry.ts`, commit, push. The anon key is meant to be public: the
   tables' policies let it insert and read nothing.
4. Keep the **service_role** key secret — it is only for the report.

## Reading it

```bash
SUPABASE_URL=https://<project>.supabase.co SUPABASE_SERVICE_KEY=<service_role key> npm run telemetry
```

Needs Node 18+ (the pinned `.node-runtime` one; the system Node 14 has no `fetch`). Prints where each campaign stands, the time and party level at every first clear, every
Guardian, Reader and Quill fight against its recommended level, the other fights, repeat clears and
nest fights, and the roadblocks met too weak and later opened.

`-- --runs` prints the roguelike's instead: players, clear rate, median run length, fights by act and node (lost, rounds, KOs), draft
pick and clear rates, and the enemies most present in lost fights. `-- --build <sha>` reads one
build. Raw rows are also browsable in Supabase's Table Editor.

## Open

- **Going public** needs an opt-in and a privacy note before this ships to strangers.
- The insert-only key can be spammed by anyone who reads the bundle; fine for friends.
