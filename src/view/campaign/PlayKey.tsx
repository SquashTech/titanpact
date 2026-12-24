import { LaunchKey } from '../shared/BigKey';

/** Long enough for the cap to spring back and the party to leave the ground. */
const SEND_OFF_MS = 440;

function hopParty(camp: HTMLElement) {
  camp
    .querySelectorAll('.cmp-camp-figure.is-party .cmp-camp-body')
    .forEach((body, i) =>
      body.animate([{ translate: '0 0' }, { translate: '0 -26px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 300, delay: i * 24, easing: 'ease-out' })
    );
}

/** The camp's Play: the camp shakes and the party hops as the trip opens. */
export function PlayKey({ onPlay }: { onPlay: () => void }) {
  return (
    <LaunchKey className="cmp-venture" root=".cmp-camp" shake=".cmp-camp-view" holdMs={SEND_OFF_MS} onLaunch={hopParty} onClick={onPlay}>
      Play
    </LaunchKey>
  );
}
