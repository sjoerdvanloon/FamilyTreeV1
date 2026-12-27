// Comparing names the way old records spell them. A match here is a reason to open a record, never a proof.

/** Spelling levelled out: ij/y/i, c/k/ck, ph/f, th/t, ae/aa, doubled letters. */
export const level = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/ij|y/g, 'i').replace(/ck|ch|c|q/g, 'k').replace(/ph/g, 'f').replace(/th/g, 't').replace(/aa|ae/g, 'a')
  .replace(/[^a-z ]/g, '').replace(/([a-z])\1/g, '$1').replace(/\s+/g, ' ').trim();

/** The last word of a name without brackets: what the archives index best. */
export const lastWord = (name: string): string => name.replace(/\(.*?\)/g, '').trim().split(/\s+/).pop() ?? '';

/** Dutch first names and the Latin and French ones the church books write. The first group that fits counts. */
const GROUPS: [string, RegExp][] = [
  ['jan', /^(jan|joan|joh|jois|jean|hans)(?!.*[ae]$)/], ['johanna', /^(jan|joan|joh|jen|jean)/],
  ['hendrik', /^(hen|hein)(?!.*a$)/], ['hendrika', /^hen/], ['dirk', /^(dirk|derk|deri|teod|dier)(?!.*a$)/], ['theodora', /^(teod|dor|dirk)/],
  ['geertrui', /^(gertr|gerd?tru)/], ['gerard', /^(gert|gerar|gerit|geri)(?!.*a$)/], ['adriaan', /^(adri|ari)(?!.*(a|tje|ke)$)/], ['adriana', /^(adri|ari)/],
  ['petronella', /^(petron|pi?e?ter?n|nel)/], ['peter', /^(pet|piet|pier)/], ['dielis', /^(diel|dilis|egid|giel|gilis|agid)/],
  ['cornelis', /^(korn|kes)(?!.*a$)/], ['cornelia', /^korn/], ['willem', /^(wil|guil)(?!.*(a|mina|mintje)$)/], ['wilhelmina', /^(wil|guil|mina)/],
  ['catharina', /^(kata|kat|trin|trijn)/], ['elisabeth', /^(elis|lisb|lijsb|betje|isab)/], ['maria', /^(mari(?!n)|mar[ie]k)/], ['martinus', /^(mart|marin)(?!.*a$)/],
  ['antoon', /^(ant|toni|teun)(?!.*(a|et|ke)$)/], ['anna', /^(an|ene)/], ['jacob', /^jak(?!.*a$)/], ['jacoba', /^jak/], ['francis', /^fran(?!.*a$)/], ['francisca', /^fran/],
  ['christiaan', /^krist(?!.*a$)/], ['christina', /^krist/], ['nicolaas', /^(nik|klas)/], ['lambert', /^lamb/], ['laurens', /^(laur|lour)/], ['matthijs', /^(mat|tijs|tis)/],
  ['gijsbert', /^gi[sj]/], ['govert', /^(god|gov)/], ['joost', /^(jost|jud|jodo)/], ['arnold', /^(arn|art)(?!.*a$)/], ['leonard', /^(lend|lenard|leon)(?!.*a$)/], ['helena', /^(hel|len)/], ['margaretha', /^(marg|griet)/],
];
/** The Dutch form of a first name, or its first four levelled letters. */
export function firstName(name: string): string {
  const word = level(name).split(' ')[0] ?? '';
  return GROUPS.find(([, form]) => form.test(word))?.[0] ?? word.slice(0, 4);
}

/** Is this word made of the father's first name? Janse, Jansen, Janz, Jans, Joannis and Joannes all belong to a Jan. */
export const isFatherName = (word: string, father: string): boolean =>
  [word, word.replace(/(?<=.{3})(ss?en?|sz?|z|zoon|dr)\.?$/i, '')].some(w => firstName(w) === firstName(father));

export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length] ?? 0;
}

/** The same surname, give or take one letter (two in a long name). */
export function likeSurname(a: string, b: string): boolean {
  const [x, y] = [level(lastWord(a)), level(lastWord(b))];
  return x !== '' && y !== '' && (x === y || distance(x, y) <= (Math.min(x.length, y.length) > 6 ? 2 : 1));
}
