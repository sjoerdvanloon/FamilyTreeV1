// A drawing to zoom and drag. What is under the pointer or between two fingers stays there; the buttons and keys keep the
// middle. From so far that names cannot be read, a click brings you closer instead of opening somebody.
import { el } from './dom.ts';

const MIN = .035, MAX = 2.5, READ = .5, NEAR = .9;
const clamp = (scale: number) => Math.min(MAX, Math.max(MIN, scale));
/** From far away the steps are bigger; otherwise it takes fifteen clicks before you can read a name. */
const step = (scale: number, closer: boolean) => clamp(closer ? scale * (scale < .3 ? 2 : 1.3) : scale / (scale <= .3 ? 2 : 1.3));
const wheel = (e: WheelEvent) => Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 32 : 1))) * (e.ctrlKey ? .01 : .002));

export interface ZoomPane {
  element: HTMLElement;
  /** Everything in sight. */
  fit(): void;
  /** Begins readable, with this part at the left, or as a whole when that is readable too. Call it once the pane is on the page. */
  start(first: Element): void;
  /** Brings a part to the middle, readable. */
  show(part: Element): void;
}

export function zoomPane(drawing: SVGSVGElement, width: number, height: number, label: string): ZoomPane {
  const size = el('div', { className: 'zoom-size' }), scroll = el('div', { className: 'zoom-scroll', tabIndex: 0, ariaLabel: label, role: 'group' }, size);
  const button = (text: string, name: string, onclick: () => void) => el('button', { type: 'button', className: 'button', ariaLabel: name, title: name, onclick }, text);
  const percent = el('output', { ariaLabel: 'Vergroting' }), far = el('p', { className: 'zoom-far', hidden: true }, 'Klik of tik op een plek om daar in te zoomen');
  const screen = button('⛶', 'Volledig scherm', () => void (document.fullscreenElement === frame ? document.exitFullscreen() : frame.requestFullscreen()));
  const tools = el('div', { className: 'zoom-tools', role: 'toolbar', ariaLabel: 'Vergroten' }, button('−', 'Uitzoomen', () => set(step(scale, false))), percent, button('+', 'Inzoomen', () => set(step(scale, true))), button('Alles', 'Alles in beeld', () => fit()), screen);
  const frame = el('div', { className: 'zoom' }, tools, el('div', { className: 'zoom-view' }, scroll, far));
  size.append(drawing);
  // An iPhone has no full screen for a part of the page.
  screen.hidden = !document.fullscreenEnabled;
  frame.onfullscreenchange = () => { screen.ariaPressed = String(document.fullscreenElement === frame); };

  let scale = 1;
  const fitting = () => clamp(Math.min(1, (scroll.clientWidth - 12) / width, (scroll.clientHeight - 12) / height));
  /** The point (x, y) of the screen stays where it is; without one, the middle. */
  function set(to: number, x?: number, y?: number) {
    const box = scroll.getBoundingClientRect(), was = drawing.getBoundingClientRect(), old = was.width / width || 1;
    x ??= box.left + box.width / 2;
    y ??= box.top + box.height / 2;
    const atX = (x - was.left) / old, atY = (y - was.top) / old;
    scale = clamp(to);
    size.style.width = `${width * scale}px`;
    size.style.height = `${height * scale}px`;
    drawing.style.transform = `scale(${scale})`;
    const now = drawing.getBoundingClientRect();
    scroll.scrollLeft += now.left + atX * scale - x;
    scroll.scrollTop += now.top + atY * scale - y;
    percent.textContent = `${Math.round(scale * 100)}%`;
    scroll.classList.toggle('far', scale < READ);
    far.hidden = scale >= READ;
  }
  function fit() { set(fitting()); scroll.scrollTo(0, 0); }
  function bring(part: Element, left: boolean) {
    const a = part.getBoundingClientRect(), b = scroll.getBoundingClientRect();
    scroll.scrollLeft += a.left - b.left - (left ? 14 : (b.width - a.width) / 2);
    scroll.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }

  // The wheel and the fingers tell more often than the screen draws: one step per frame is enough.
  let wanted: [number, number, number] | undefined;
  const soon = (to: number, x: number, y: number) => {
    if (!wanted) requestAnimationFrame(() => { const w = wanted; wanted = undefined; if (w && frame.isConnected) set(...w); });
    wanted = [to, x, y];
  };
  scroll.addEventListener('wheel', e => {
    if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
    const now = wanted?.[0] ?? scale, next = Math.max(Math.min(now, fitting()), clamp(now * wheel(e)));
    // Everything is in sight already: scrolling on moves the page.
    if (next === now && !e.ctrlKey && e.deltaY > 0) return;
    e.preventDefault();
    soon(next, e.clientX, e.clientY);
  }, { passive: false });

  // A mouse may start to drag on a name; only after 5 pixels it is a drag and no click. One finger scrolls by itself.
  let drag: [number, number, number, number] | undefined, moved = false;
  scroll.onpointerdown = e => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) drag = [e.clientX, e.clientY, scroll.scrollLeft, scroll.scrollTop]; };
  scroll.onpointermove = e => {
    if (!drag) return;
    const dx = drag[0] - e.clientX, dy = drag[1] - e.clientY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) { moved = true; scroll.setPointerCapture(e.pointerId); scroll.classList.add('dragging'); }
    scroll.scrollLeft = drag[2] + dx;
    scroll.scrollTop = drag[3] + dy;
  };
  scroll.onpointerup = scroll.onpointercancel = () => { drag = undefined; scroll.classList.remove('dragging'); };
  // Before the click that opens somebody. A click from the keyboard has detail 0.
  scroll.addEventListener('click', e => {
    if (moved) { moved = false; e.stopPropagation(); return; }
    if (scale < READ && e.detail) { e.stopPropagation(); set(NEAR, e.clientX, e.clientY); }
  }, true);

  // Two fingers: pinch and move at once.
  let fingers: { x: number; y: number; apart: number } | undefined;
  const pinch = ([a, b]: Touch[]) => a && b ? { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, apart: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 } : undefined;
  scroll.addEventListener('touchstart', e => { fingers = e.touches.length === 2 ? pinch([...e.touches]) : undefined; if (fingers) e.preventDefault(); }, { passive: false });
  scroll.addEventListener('touchmove', e => {
    const now = fingers && pinch([...e.touches]);
    if (!fingers || !now) return;
    e.preventDefault();
    scroll.scrollLeft -= now.x - fingers.x;
    scroll.scrollTop -= now.y - fingers.y;
    soon((wanted?.[0] ?? scale) * now.apart / fingers.apart, now.x, now.y);
    fingers = now;
  }, { passive: false });
  scroll.addEventListener('touchend', e => { if (e.touches.length < 2) fingers = undefined; });

  scroll.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['+', '=', '-'].includes(e.key)) { e.preventDefault(); set(step(scale, e.key !== '-')); }
    else if (e.key === '0') { e.preventDefault(); fit(); }
  });

  return {
    element: frame, fit,
    start(first) { fit(); if (scale < .75) { set(.75); bring(first, true); } },
    show(part) { if (scale < READ) set(NEAR); bring(part, false); },
  };
}
