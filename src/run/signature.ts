// A Reader's signature hero beside the chapter's Guardian (docs/guardian-pairs.md, 2026-12-28, per user direction):
// taken by the ink on the way up, with the Reader's own kit for it as far as its level has learned.

import { campaignHero, type CampaignContent } from './campaign';
import { formsFor, wearForm } from './campaignForms';
import { learnsetFor } from './learnset';
import { MOVE_CAP } from './progression';
import type { RosterEntry } from './state';
import { gyms } from '../data/gyms';

/** From this level it fights as it does in the rematch. */
const REMATCH_KIT_LEVEL = 40;
/** From this level it has walked a road: it wears the form its rematch does. */
const FORM_LEVEL = 20;

export function signatureEntry(content: CampaignContent, dungeonId: string, level: number, random: () => number): RosterEntry | null {
  const gym = gyms.find((g) => g.dungeonId === dungeonId);
  if (!gym) return null;
  const id = gym.signatureHeroId;
  const [first, rematch] = gym.bouts.map((b) => b.team.find((h) => h.heroId === id));
  const grown = campaignHero(content, id, id, level, random);
  const learned = learnsetFor(content.heroes[id], content.progression, content.moves).filter((e) => e.level <= level).map((e) => e.moveId);
  const wanted = [...(level >= REMATCH_KIT_LEVEL ? rematch?.moveIds ?? [] : []), ...(first?.moveIds ?? []), ...grown.unlockedMoveIds];
  const kit = [...new Set(wanted)].filter((m) => learned.includes(m)).slice(0, MOVE_CAP);
  const armed = { ...grown, unlockedMoveIds: kit, spareMoveIds: [] };
  return level >= FORM_LEVEL ? wearForm(armed, formsFor(id)[rematch?.form ?? 0]) : armed;
}
