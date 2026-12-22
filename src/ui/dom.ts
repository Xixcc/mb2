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
