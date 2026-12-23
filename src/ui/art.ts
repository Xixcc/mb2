/** Bütün görseller kodla üretilen SVG: dış dosya yok, telif riski yok. Girdiler yalnızca sabitlerdir. */
import type { Ingredient } from '../core/config';
import type { Face } from '../core/shift';

const INK = '#2d1b33';
const S = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;

const FOOD: Record<Ingredient, string> = {
  ekmek: `<path d="M4 27q2-15 20-15t20 15q1 9-6 10H10q-7-1-6-10z" fill="#e3a85a" stroke="#2d1b33" stroke-width="3" stroke-linejoin="round"/><path d="M15 17l4 8M24 16l4 8M33 18l3 7" stroke="#a86a2c" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  et: `<g ${S} fill="#a8552e"><path d="M7 30q2-14 16-16 10 0 8 8-2 12-16 14-9 0-8-6z"/><path d="M19 37q3-13 16-15 9 1 6 10-4 10-15 10-7-1-7-5z" fill="#c26a37"/></g><path d="M13 27q6-7 13-8M26 36q5-7 10-8" stroke="#7a3818" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  domates: `<circle cx="24" cy="24" r="17" fill="#ff5449" ${S}/><circle cx="24" cy="24" r="11" fill="#ff8a7a"/><path d="M24 14v20M14 24h20" stroke="#ff5449" stroke-width="3"/><g fill="#ffe08a"><circle cx="19" cy="19" r="2"/><circle cx="29" cy="19" r="2"/><circle cx="19" cy="29" r="2"/><circle cx="29" cy="29" r="2"/></g>`,
  sogan: `<g fill="none"><circle cx="20" cy="22" r="13" stroke="${INK}" stroke-width="8"/><circle cx="20" cy="22" r="13" stroke="#c979d9" stroke-width="4"/><circle cx="30" cy="29" r="11" stroke="${INK}" stroke-width="8"/><circle cx="30" cy="29" r="11" stroke="#e5b2ee" stroke-width="4"/></g>`,
  patates: `<g ${S} fill="#ffd44d"><path d="M12 24l-2-15 6-1 2 16zM20 23V5h7v18zM29 23l3-16 6 1-2 17z"/><path d="M9 22h30l-4 21H13z" fill="#e8483f"/></g><path d="M20 29q4 6 8 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  tursu: `<g ${S}><path d="M10 36q-6-6 6-18t19-9q6 5-6 18t-19 9z" fill="#8fbf3f"/></g><g fill="#d5ee8e"><circle cx="18" cy="31" r="2.5"/><circle cx="24" cy="24" r="2.5"/><circle cx="30" cy="18" r="2.5"/></g>`,
  sos: `<g ${S}><path d="M17 17h14l2 6v18q0 3-3 3H18q-3 0-3-3V23z" fill="#e8322f"/><path d="M19 9h10v8H19z" fill="#3fae5a"/><path d="M22 4h4v5h-4z" fill="#3fae5a"/></g><path d="M24 26q7 8 0 12-7-4 0-12z" fill="#ffd44d"/>`,
  ayran: `<g ${S}><path d="M13 10h22l-3 33H16z" fill="#fff"/><path d="M12 10q3-7 9-3 5-5 9 0 6-2 6 3z" fill="#f4fbff"/><path d="M29 8l6-6" fill="none"/></g><path d="M16 23h16l-1 11H17z" fill="#59b8ff"/>`,
  biber: `<g ${S}><path d="M14 14q12-6 18 4 8 14 8 24-12-2-22-12-10-9-4-16z" fill="#4cbb4c"/><path d="M17 14q-3-7-9-7" fill="none"/></g><path d="M20 20q8 4 13 14" stroke="#9be58a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
};

function svg(box: string, body: string, cls: string): SVGElement {
  const template = document.createElement('template');
  template.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="${box}">${body}</svg>`;
  return template.content.firstElementChild as SVGElement;
}

export const food = (item: Ingredient, cls = 'food'): SVGElement => svg('0 0 48 48', FOOD[item], cls);

export type Mood = 'happy' | 'ok' | 'angry';

interface Look {
  skin: string;
  shirt: string;
  /** Başın arkasında kalan parçalar (saç, örtü). */
  back?: string;
  front: string;
}

const LOOKS: Record<Exclude<Face, 'kedi'>, Look> = {
  teyze: {
    skin: '#f4c29a', shirt: '#8e5bd0',
    back: `<path d="M18 58q-6-48 32-48t32 48l-6 16H24z" fill="#e8567c" ${S}/>`,
    front: `<path d="M25 37q25-30 50 0-25-12-50 0z" fill="#e8567c" ${S}/><g fill="#fff"><circle cx="38" cy="24" r="2"/><circle cx="55" cy="20" r="2"/><circle cx="66" cy="28" r="2"/></g>`,
  },
  amca: {
    skin: '#e8ab80', shirt: '#4f7d5c',
    front: `<path d="M24 34q4-22 28-20 22 2 24 20z" fill="#7b6a58" ${S}/><path d="M50 34h34q0 8-14 6z" fill="#655546" ${S}/><path d="M50 62q-10-6-18 4 10 6 18-1 8 7 18 1-8-10-18-4z" fill="#d8d3cc" ${S}/>`,
  },
  ogrenci: {
    skin: '#c98a62', shirt: '#2f9fd8',
    front: `<path d="M25 40q-2-30 27-28 26 2 23 28-8-16-22-15-12 14-28 15z" fill="#3b2418" ${S}/><path d="M20 50q-4-48 30-46t30 46" fill="none" stroke="#ffce3a" stroke-width="6"/><g fill="#ffce3a" ${S}><rect x="14" y="42" width="12" height="20" rx="6"/><rect x="74" y="42" width="12" height="20" rx="6"/></g>`,
  },
  abla: {
    skin: '#f7d0ad', shirt: '#ff7b54',
    back: `<path d="M16 78q4-20 6-40 4-30 28-30t28 30q2 20 6 40z" fill="#5a2e1f" ${S}/>`,
    front: `<path d="M25 38q4-24 27-24 20 0 23 24-18 0-30-13-6 12-20 13z" fill="#5a2e1f" ${S}/><circle cx="70" cy="22" r="6" fill="#ffce3a" ${S}/>`,
  },
  cocuk: {
    skin: '#f4bd92', shirt: '#ffce3a',
    front: `<path d="M24 36q2-22 26-22t26 22z" fill="#e8483f" ${S}/><path d="M50 14V6" ${S}/><path d="M50 7q-14-8-16 0 8 5 16 0 14-8 16 0-8 5-16 0z" fill="#59b8ff" ${S}/><g fill="#d98a5c"><circle cx="31" cy="58" r="1.6"/><circle cx="36" cy="61" r="1.6"/><circle cx="66" cy="61" r="1.6"/><circle cx="71" cy="58" r="1.6"/></g>`,
  },
  usta: {
    skin: '#b9764e', shirt: '#56607a',
    front: `<path d="M26 34q6-20 24-20t24 20q-24-8-48 0z" fill="#2b2b33" ${S}/><path d="M27 60q4 28 23 28t23-28q-8 12-23 7-15 5-23-7z" fill="#2b2b33" ${S}/>`,
  },
};

function face(mood: Mood, eyeY: number): string {
  const eyes =
    mood === 'happy'
      ? `<path d="M33 ${eyeY}q5-7 10 0M57 ${eyeY}q5-7 10 0" fill="none" ${S}/>`
      : `<g fill="${INK}"><circle cx="38" cy="${eyeY}" r="4"/><circle cx="62" cy="${eyeY}" r="4"/></g>`;
  const brows =
    mood === 'angry' ? `<path d="M31 ${eyeY - 11}l13 6M69 ${eyeY - 11}l-13 6" ${S} stroke-width="3.5"/>` : '';
  const mouth = {
    happy: `<path d="M39 68q11 14 22 0z" fill="#7a2942" ${S}/>`,
    ok: `<path d="M42 71q8 5 16 0" fill="none" ${S}/>`,
    angry: `<path d="M41 75q9-10 18 0" fill="none" ${S}/>`,
  }[mood];
  return eyes + brows + mouth;
}

export function person(who: Face, mood: Mood): SVGElement {
  if (who === 'kedi') {
    const body =
      `<path d="M14 100q6-24 36-24t36 24z" fill="#ffa843" ${S}/>` +
      `<path d="M19 46L18 8l24 18zM81 46L82 8 58 26z" fill="#ffa843" ${S}/>` +
      `<ellipse cx="50" cy="54" rx="34" ry="30" fill="#ffa843" ${S}/>` +
      `<path d="M41 26l2 10M50 24v11M59 26l-2 10" stroke="#d9701f" stroke-width="4" stroke-linecap="round"/>` +
      `<ellipse cx="50" cy="68" rx="17" ry="12" fill="#fff0d6"/>` +
      face(mood, 50) +
      `<ellipse cx="50" cy="62" rx="4" ry="3" fill="#ff6f91"/>` +
      `<path d="M30 64L6 60M30 70L8 74M70 64l24-4M70 70l22 4" stroke="${INK}" stroke-width="1.5"/>`;
    return svg('0 0 100 100', body, 'person');
  }
  const look = LOOKS[who];
  const skin = mood === 'angry' ? '#f0805f' : look.skin;
  const body =
    (look.back ?? '') +
    `<path d="M12 100q4-24 38-24t38 24z" fill="${look.shirt}" ${S}/>` +
    `<ellipse cx="50" cy="50" rx="27" ry="31" fill="${skin}" ${S}/>` +
    `<g fill="rgba(255,90,110,.35)"><circle cx="31" cy="62" r="5"/><circle cx="69" cy="62" r="5"/></g>` +
    face(mood, 50) +
    look.front;
  return svg('0 0 100 100', body, 'person');
}

/** Döner şişi: dokununca et kesilir. */
export function spit(): SVGElement {
  return svg(
    '0 0 60 100',
    `<path d="M30 2v96" stroke="#9aa3b8" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M14 14q16-8 32 0l-6 66q-10 7-20 0z" fill="#b9602f" ${S}/>` +
      `<g class="meat-lines" stroke="#7a3818" stroke-width="3" fill="none" stroke-linecap="round"><path d="M17 28q13 7 26 0M18 44q12 7 24 0M20 60q10 6 20 0"/></g>` +
      `<path d="M20 18q-2 26 3 54" stroke="#e39a5c" stroke-width="4" fill="none" stroke-linecap="round"/>` +
      `<g fill="#e8483f" ${S}><circle cx="30" cy="9" r="7"/></g><path d="M8 92h44" ${S} stroke-width="6"/>`,
    'spit',
  );
}

const ICONS = {
  map: `<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z" fill="#8fe0a0" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 3v16M15 5v16" fill="none" stroke="${INK}" stroke-width="1.6"/>`,
  book: `<path d="M5 3h13a1 1 0 011 1v16a1 1 0 01-1 1H6a2 2 0 01-2-2V5a2 2 0 011-2z" fill="#7fc4ff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 16c-6-3.500-3-9 0-6 3-3 6 2.500 0 6z" fill="#ff4d6d" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`,
  bolt: `<path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="#ffd44d" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  flame: `<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3 0-6 2-10z" fill="#ff7a1a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12c2 2 3 3 3 5a3 3 0 01-6 0c0-2 2-3 3-5z" fill="#ffd44d"/>`,
  tea: `<path d="M7 4h10c0 4-3 5-3 8s3 3 2 8H8c-1-5 2-5 2-8s-3-4-3-8z" fill="#e8613a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 4h10M4 21h16" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  helper: `<circle cx="12" cy="13" r="8" fill="#f4bd92" stroke="${INK}" stroke-width="1.8"/><path d="M5 10q1-7 7-7t7 7z" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 13v1M15 13v1M9 17q3 2 6 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  coin: `<circle cx="12" cy="12" r="9.5" fill="#ffce3a" stroke="${INK}" stroke-width="2"/><path d="M10 6v12q6 0 7-6M7 11l7-3M7 14.500l7-3" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  heart: `<path d="M12 21C4 15 2 11 3 7.5 4.5 3 10 3 12 7c2-4 7.5-4 9 .5 1 3.5-1 7.5-9 13.500z" fill="#ff4d6d" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  star: `<path d="M12 2l3 6.5 7 .8-5 4.8 1.4 7L12 17.6 5.6 21l1.4-7-5-4.8 7-.8z" fill="#ffce3a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  trash: `<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  play: `<path d="M8 5l12 7-12 7z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  back: `<path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  moon: `<path d="M20 15A9 9 0 119 4a7 7 0 0011 11z" fill="#ffe58a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  shop: `<path d="M4 4h16l1 6q-1.5 3-4.5 1-2 2.5-4.5 0-2.5 2.5-4.5 0-3 2-4.5-1z" fill="#ff7b54" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 12v8h14v-8M10 20v-5h4v5" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  list: `<path d="M4 6l2 2 3-4M4 14l2 2 3-4M12 6h8M12 14h8M5 20h15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  gift: `<path d="M3 9h18v4H3zM5 13h14v8H5z" fill="#ff5d9e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9v12M12 9C4 9 6 1 12 9c6-8 8 0 0 0" fill="none" stroke="${INK}" stroke-width="1.8"/>`,
  gear: `<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-dasharray="3.6 2.3"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="3"/>`,
} as const;

export const icon = (name: keyof typeof ICONS): SVGElement => svg('0 0 24 24', ICONS[name], `icon icon-${name}`);
