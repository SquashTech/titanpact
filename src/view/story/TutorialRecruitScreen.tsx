import { useMemo, useState } from 'react';
import { allCombatants } from '../../data/content';
import { heroes } from '../../data/heroes';
import { TUTORIAL_LEVEL } from '../../data/tutorial';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { recruitableOfType, recruitTypeOffers, rollRecruitHero } from '../../run/recruitNode';
import type { RosterEntry, RunState } from '../../run/state';
import { storyEntry } from '../../run/story';
import { RecruitNodeScreen, type RecruitOffer } from '../run/RecruitNodeScreen';
import { seededRandom } from '../shared/seededRandom';

interface Props {
  run: RunState;
  onRunChange: (next: RunState) => void;
  onContinue: () => void;
}

const SEED = 2026;

/** The tutorial's Recruit (docs/the-tutorial.md §3): the run's own three types, its hero joining at the party's level. */
export function TutorialRecruitScreen({ run, onRunChange, onContinue }: Props) {
  const catalog = useMemo(() => Object.fromEntries(Object.values(heroes).filter((hero: HeroDefinition) => !hero.unlock).map((hero) => [hero.id, hero])), []);
  // Read once, so the joining hero does not reshuffle the offer.
  const [offers] = useState<RecruitOffer[]>(() =>
    recruitTypeOffers(run, catalog, [], seededRandom(SEED, 'types')).map((type) => ({ type, heroIds: recruitableOfType(run, catalog, type) }))
  );
  const [pickedType, setPickedType] = useState<TypeId | null>(null);
  const entryFor = (type: TypeId): RosterEntry | null => {
    const heroId = rollRecruitHero(run, catalog, type, seededRandom(SEED, `hero:${type}`));
    return heroId ? storyEntry({ rosterId: `recruit-${heroId}`, heroId, level: TUTORIAL_LEVEL }, allCombatants[heroId]) : null;
  };
  return (
    <RecruitNodeScreen
      run={run}
      offers={offers}
      entryFor={entryFor}
      pickedType={pickedType}
      onPick={setPickedType}
      onRunChange={onRunChange}
      onContinue={onContinue}
    />
  );
}
