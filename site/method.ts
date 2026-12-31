// Werkwijze: how a round of research runs, as flowcharts with the explanation beside them.
import { EVERY_ROUND, type Flow, KINDS } from '../src/method.ts';
import { detail, el } from './dom.ts';

let loading: Promise<unknown> | undefined;
/** Mermaid is a plain script of some megabytes, so it comes only with this page. */
const mermaid = () => loading ??= new Promise((done, fail) => {
  const script = el('script', { src: './mermaid/mermaid.tiny.js', onload: () => done((globalThis as { mermaid?: unknown }).mermaid), onerror: () => { script.remove(); loading = undefined; fail(Error('Mermaid did not load')); } });
  document.head.append(script);
});
const chart = (flow: Flow) => el('sj-flow', {
  mermaid, label: flow.name, locale: 'nl', legend: { good: 'Bewezen', warning: 'Nog niet zeker, of niet voor iedereen', bad: 'Valt af' },
  steps: flow.steps.map((s, i) => ({ ...s, key: String(i + 1) })), lines: flow.lines.map(([from, to, label]) => ({ from: String(from), to: String(to), ...(label ? { label } : {}) })),
});

export function methodPage(page: HTMLElement, kind: string) {
  const under = el('div'), first = Object.keys(KINDS)[0] ?? '';
  const choice = el('sj-toggle-group', { shape: 'pill', label: 'Soort ronde', options: Object.entries(KINDS).map(([value, flow]) => ({ value, label: flow.name })) });
  const show = (key: string) => {
    const flow = KINDS[key];
    if (!flow) return;
    choice.value = [key];
    under.replaceChildren(el('p', {}, flow.when), chart(flow), flow.skill ? el('p', { className: 'quiet' }, 'Een AI-assistent volgt deze stappen met de skill ', el('code', {}, flow.skill), '.') : '');
  };
  choice.addEventListener('selection-change', e => { const key = detail<{ value: string[] }>(e).value[0]; if (key) { history.replaceState(null, '', `#werkwijze/${key}`); show(key); } });
  page.replaceChildren(el('h2', {}, 'Zo loopt een onderzoeksronde'), el('p', {}, 'Het onderzoek gaat in rondes. Elke ronde volgt dezelfde weg, van kiezen tot online zetten. Klik op een blok in het schema om de uitleg erbij te zien.'), chart(EVERY_ROUND),
    el('h2', {}, 'Soorten rondes'), el('p', {}, 'Waar het zoeken begint en wanneer het stopt, verschilt per soort. Het bewijs wordt altijd op dezelfde manier gewogen.'), choice, under);
  show(kind in KINDS ? kind : first);
}
