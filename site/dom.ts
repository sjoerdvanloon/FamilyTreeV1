// Small helpers to make elements. Text is never read as HTML.
export type Child = Node | string | false | undefined;
const real = (children: Child[]) => children.filter((c): c is Node | string => c !== false && c !== undefined && c !== '');

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...real(children));
  return node;
}
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number> = {}, ...children: Child[]): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  node.append(...real(children));
  return node;
}
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw Error(`#${id} is missing`);
  return node as T;
}
export const list = (...items: HTMLElement[]) => el('ul', { className: 'plain' }, ...items.map(i => i.localName === 'li' ? i : el('li', {}, i)));
/** What an element of SjoerdUi tells in its event. */
export const detail = <T>(event: Event): T => (event as CustomEvent<T>).detail;

/** A long list in steps, so thousands of rows do not come into the page at once. */
export function inSteps<T>(items: T[], row: (item: T) => HTMLElement, step = 60): HTMLElement {
  const rows = el('ul', { className: 'plain' }), more = el('button', { type: 'button', className: 'button' }), box = el('div', {}, rows, more);
  let shown = 0;
  const next = () => {
    const first = shown;
    rows.append(...items.slice(shown, shown + step).map(row));
    shown = Math.min(items.length, shown + step);
    more.textContent = `Toon er nog ${Math.min(step, items.length - shown)} (${items.length - shown} over)`;
    more.hidden = shown === items.length;
    if (first) rows.children[first]?.querySelector('button')?.focus({ preventScroll: true });
  };
  more.onclick = next;
  next();
  return box;
}
