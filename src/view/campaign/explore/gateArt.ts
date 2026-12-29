// What bars a path, shut and then open. A location's land picks from these by its own gate ids.
import { props } from '../../run/roadScenery';
import type { GateArt } from './land';

const K = `stroke="${props.INK}" stroke-linejoin="round" stroke-linecap="round"`;
const grown = (art: string, dy = -44) => `<g transform="translate(-24 ${dy}) scale(1.4)">${art}</g>`;

const BRAMBLE = 'M10 88 C20 40 50 90 58 46 S96 40 110 88 M8 74 C34 60 44 96 66 70 S100 66 112 76 M28 90 C24 60 60 40 86 90';
const bramble = (stem: string, thorn: string) =>
  `<g fill="none"><path d="${BRAMBLE}" ${K} stroke-width="11"/><path d="${BRAMBLE}" stroke="${stem}" stroke-width="6" stroke-linecap="round"/></g>${[[24, 60], [44, 70], [58, 46], [76, 60], [94, 58], [66, 84], [34, 84], [100, 80]].map(([x, y]) => `<path d="M${x - 5} ${y} L${x} ${y - 11} L${x + 5} ${y} Z" fill="${thorn}" ${K} stroke-width="2"/>`).join('')}`;
const ash = '<ellipse cx="60" cy="86" rx="40" ry="9" fill="#4a3a44" opacity="0.35"/>';
const dark =
  '<ellipse cx="60" cy="58" rx="56" ry="40" fill="#1a1230"/><ellipse cx="34" cy="40" rx="30" ry="24" fill="#1a1230"/><ellipse cx="88" cy="38" rx="28" ry="24" fill="#1a1230"/><ellipse cx="60" cy="60" rx="38" ry="24" fill="#2e2150"/><g class="xp-eyes"><ellipse cx="48" cy="54" rx="4" ry="6" fill="#ffe9a0"/><ellipse cx="68" cy="54" rx="4" ry="6" fill="#ffe9a0"/></g>';
const DEAD_VINE = 'M60 90 C54 78 66 72 58 62 S48 54 54 48';
const VINE = 'M60 92 C40 70 74 56 52 34 S26 14 22 2';
const FOAM = 'M2 84 q14 -26 28 -4 q14 -30 30 -4 q14 -28 30 0 q12 -20 26 2';
const ROOT = 'M-34 96 C-6 40 24 84 58 48 S112 34 156 96 M0 98 C24 66 62 100 86 66 S122 70 136 98';
const ROOT_UP = 'M-34 96 C-20 60 0 70 4 40 M156 96 C140 60 122 70 116 40';
const stone = (x: number, y: number, h: number, rune: string, lit: boolean) =>
  `<path d="M${x - 15} ${y} L${x - 13} ${y - h + 8} Q${x} ${y - h - 8} ${x + 13} ${y - h + 8} L${x + 15} ${y} Z" fill="${lit ? '#b9a8e0' : '#8d8aa4'}" ${K} stroke-width="3.4"/><path d="${rune}" transform="translate(${x} ${y - h / 2})" fill="none" stroke="${lit ? '#fff3a0' : '#5a5674'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const RUNES = ['M-5 9 V-9 L5 -2 L-5 4', 'M0 10 V-10 M-6 -4 L0 2 L6 -4', 'M-5 -9 L5 0 L-5 9'];
const stones = (lit: boolean) => stone(20, 82, 62, RUNES[0], lit) + stone(100, 82, 62, RUNES[2], lit) + (lit ? '' : stone(60, 92, 54, RUNES[1], false));

export const gateArt = {
  brambles: { shut: bramble('#6a3f5c', '#c9667e'), open: ash },
  thorns: { shut: grown(bramble('#6a3f5c', '#c9667e')), open: ash, badge: 92 },
  ironwood: { shut: grown(bramble('#4c4f6a', '#e09a3a')), open: ash, badge: 92 },
  /** Lily pads the way a swimmer goes. */
  water: { shut: '', open: [[70, 88], [48, 62], [34, 34]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="8" fill="#5fae55" ${K} stroke-width="3"/><path d="M${x} ${y} l12 -4" stroke="#2f7a44" stroke-width="2"/>`).join('') },
  dark: { shut: dark, open: '', badge: 112 },
  gloom: { shut: grown(dark, -40), open: '', badge: 140 },
  vine: {
    shut: `<path d="${DEAD_VINE}" fill="none" ${K} stroke-width="8"/><path d="${DEAD_VINE}" fill="none" stroke="#a08a5a" stroke-width="4" stroke-linecap="round"/><path d="M58 66 q-14 -2 -14 8 q10 2 14 -8" fill="#b8a066" ${K} stroke-width="2"/>`,
    open: `<path d="${VINE}" fill="none" ${K} stroke-width="14"/><path d="${VINE}" fill="none" stroke="#4fae45" stroke-width="8" stroke-linecap="round"/>${[[52, 74, 1], [62, 56, -1], [54, 38, 1], [36, 20, -1], [28, 10, 1]].map(([x, y, s]) => `<path d="M${x} ${y} q${16 * s} -14 ${26 * s} 0 q${-12 * s} 12 ${-26 * s} 0" fill="#7fd06a" ${K} stroke-width="2.4"/>`).join('')}`,
  },
  torrent: {
    shut: `<g fill="none" stroke-linecap="round"><path d="${FOAM}" ${K} stroke-width="16"/><path d="${FOAM}" stroke="#e8fbff" stroke-width="9"/><path d="M10 98 q16 -16 32 0 q16 -18 34 0 q14 -14 30 0" stroke="#9be6f0" stroke-width="6"/></g>`,
    open: [[62, 112], [58, 92], [62, 72]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="#d8f4ff" ${K} stroke-width="3"/>`).join(''),
  },
  root: {
    shut: `<g fill="none"><path d="${ROOT}" ${K} stroke-width="26"/><path d="${ROOT}" stroke="#7a5a4a" stroke-width="18" stroke-linecap="round"/><path d="M-22 84 C0 52 26 80 56 54 M92 54 q30 8 48 34" stroke="#a5806a" stroke-width="4" stroke-linecap="round"/></g>`,
    open: `<g fill="none"><path d="${ROOT_UP}" ${K} stroke-width="22"/><path d="${ROOT_UP}" stroke="#7a5a4a" stroke-width="14" stroke-linecap="round"/></g>`,
    badge: 84,
  },
  stones: { shut: stones(false), open: stones(true), badge: 96 },
  /** The way into the next area. */
  arch: {
    shut: `<path d="M20 90 V46 Q60 8 100 46 V90 Z" fill="#8a7f9e" ${K} stroke-width="4"/><path d="M34 90 V52 Q60 26 86 52 V90 Z" fill="#4a3f66" ${K} stroke-width="3"/><path d="M60 38 V90" ${K} stroke-width="3"/><rect x="50" y="60" width="20" height="17" rx="4" fill="#ffc93f" ${K} stroke-width="3"/><path d="M54 60 v-5 a6 6 0 0 1 12 0 v5" fill="none" ${K} stroke-width="3.4"/>`,
    open: `<path d="M20 90 V46 Q60 8 100 46 V90 H86 V52 Q60 26 34 52 V90 Z" fill="#8a7f9e" ${K} stroke-width="4"/>`,
  },
  trunk: { shut: '', open: '' },
} satisfies Record<string, GateArt>;
