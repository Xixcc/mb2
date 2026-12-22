type Child = Node | string | null | false | undefined;

/** Küçük DOM yardımcısı; metinler textContent ile eklenir (innerHTML yok). */
export function h(
  tag: string,
  props: { class?: string; onClick?: () => void; disabled?: boolean } = {},
  ...children: Child[]
): HTMLElement {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.onClick) el.addEventListener('click', props.onClick);
  if (props.disabled) el.setAttribute('disabled', '');
  for (const child of children) if (child !== null && child !== false && child !== undefined) el.append(child);
  return el;
}

const ICONS = {
  play: '<path d="M8 5l12 7-12 7z"/>',
  cat: '<path d="M4 4l5 3.5a9 9 0 016 0L20 4v9c0 4.5-3.6 7-8 7s-8-2.5-8-7z"/>',
  list: '<path d="M4 6l2 2 3-4M4 14l2 2 3-4M12 6h8M12 14h8M5 20h15" fill="none" stroke-width="2.6"/>',
  gift: '<path d="M3 9h18v4H3zM5 13h14v8H5z"/><path d="M12 9v12M12 9C4 9 6 1 12 9c6-8 8 0 0 0" fill="none" stroke-width="2.2"/>',
  gear: '<circle cx="12" cy="12" r="7" fill="none" stroke-width="4" stroke-dasharray="3.4 2.1"/><circle cx="12" cy="12" r="5" fill="none" stroke-width="3"/>',
  back: '<path d="M14 5l-7 7 7 7" fill="none" stroke-width="3.5"/>',
  calendar: '<path d="M4 6h16v14H4z" fill="none" stroke-width="2.6"/><path d="M4 10h16M8 3v5M16 3v5" stroke-width="2.6"/>',
  fish: '<path d="M2 12c3-6 11-7 15-1l5-4v10l-5-4c-4 6-12 5-15-1z"/>',
} as const;

/** Yalnızca yukarıdaki sabit çizimlerden SVG üretir. */
export function icon(name: keyof typeof ICONS): Element {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon icon-${name}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return template.content.firstElementChild!;
}
