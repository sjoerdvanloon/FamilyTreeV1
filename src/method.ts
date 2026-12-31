// How a round of research runs: one flow for every round, and one per kind of round. The page Werkwijze draws them.
// A kind has a skill in .claude/skills with the same way of working; change them together.

export interface Flow {
  name: string;
  /** What this kind is for. */
  when: string;
  skill?: string;
  steps: { label: string; detail: string; kind: 'start' | 'end' | 'question' | 'step' | 'good' | 'warning' | 'bad' }[];
  /** From and to are the numbers of the steps, from 1. */
  lines: [from: number, to: number, label?: string][];
}
const flow = (name: string, when: string, skill: string, steps: [Flow['steps'][number]['kind'], string, string][], lines: Flow['lines']): Flow => ({ name, when, ...(skill ? { skill } : {}), steps: steps.map(([kind, label, detail]) => ({ kind, label, detail })), lines });

export const EVERY_ROUND: Flow = flow('Elke ronde', '', '', [
    ['start', 'Kies een soort ronde', 'Een ronde gaat over één onderwerp, zoals een generatie, een tak of een paar zwakke schakels.'],
    ['step', 'Kijk waar het zwak is', 'Welke ouders zijn nog niet bewezen, en welke datums missen? En wat is er al geprobeerd?'],
    ['step', 'Zoek in registers en akten', 'Eerst in de index van de archieven, daarna waar het kan in de scan zelf. Oude namen worden op meer manieren gespeld, dus elke naam wordt een paar keer gezocht.'],
    ['question', 'Noemt een akte de ouders?', 'Bijvoorbeeld een huwelijksakte, een voogdij of een verdeling van een erfenis. Dezelfde naam is nooit genoeg.'],
    ['question', 'Kloppen de drie toetsen?', 'Is er alleen een doop die past? Dan moet dit kloppen: een eigen akte noemt de voornaam van de vader, er is geen ander echtpaar dat past, en familie duikt later op als getuige.'],
    ['good', 'Onderbouwd', 'Het verband is bewezen. Alleen achter zo’n schakel wordt een lijn langer gemaakt.'],
    ['warning', 'Waarschijnlijk of voorlopig', 'Er is iets gevonden dat past, maar het bewijs is niet rond. Dat staat er dan ook bij.'],
    ['bad', 'Verband vervalt', 'Iets spreekt het tegen, zoals een andere vader in een erfenis. De lijn gaat eraf, ook als hij daardoor korter wordt.'],
    ['step', 'Leg vast, met de bron', 'Ook wat niets opleverde komt in het verslag. Anders wordt het later nog een keer gezocht.'],
    ['question', 'Is het onderwerp klaar?', 'Zo niet, dan gaat het zoeken verder met de volgende persoon.'],
    ['step', 'Controleer', 'De computer kijkt of jaartallen kunnen kloppen, of elke bron bestaat en of er niets over levende mensen op de openbare site komt.'],
    ['end', 'Zet online', 'De ronde komt met een verslag in de onderzoekstijdlijn.'],
  ], [[1, 2], [2, 3], [3, 4], [4, 6, 'ja'], [4, 5, 'nee'], [5, 6, 'alle drie'], [5, 7, 'niet alle drie'], [5, 8, 'het botst'], [6, 9], [7, 9], [8, 9], [9, 10], [10, 3, 'nee'], [10, 11, 'ja'], [11, 12]]);

export const KINDS: Record<string, Flow> = {
  generatie: flow('Een generatie', 'Voor de mensen die het dichtstbij staan. Eerst is een generatie af, dan pas komt de volgende.', 'stamboom-onderzoek', [
    ['start', 'Neem de eerste generatie die niet af is', 'Er wordt gewerkt van nu naar vroeger.'],
    ['step', 'Zoek doop, huwelijk en overlijden', 'Voor iedereen in die generatie tegelijk, niet naam voor naam.'],
    ['question', 'Zijn de ouders bewezen?', 'Een huwelijksakte van na 1811 noemt vaak de ouders van allebei.'],
    ['step', 'Zoek in andere akten', 'Bij de notaris, de voogden en de schepenbank staan ouders die het doopboek niet noemt.'],
    ['question', 'Nu wel bewezen?', 'Lukt het na al deze bronnen niet, dan gaat het onderzoek door met de volgende persoon.'],
    ['warning', 'Blijft waarschijnlijk', 'De lijn wordt hier niet langer gemaakt zolang er nog bronnen over zijn.'],
    ['step', 'Vul het leven aan', 'Broers en zussen, beroep, woonplaats en een bidprentje of foto.'],
    ['end', 'Ga een generatie terug', 'Als iedereen aan de beurt is geweest.'],
  ], [[1, 2], [2, 3], [3, 7, 'ja'], [3, 4, 'nee'], [4, 5], [5, 7, 'ja'], [5, 6, 'nee'], [6, 8], [7, 8]]),
  'lange-lijnen': flow('Lange lijnen', 'Voor de oudste voorouders. Een lijn is zo sterk als de zwakste schakel, dus eerst steviger en dan pas langer.', 'stamboom-lange-lijnen', [
    ['start', 'Zoek de zwakste schakels', 'Bij elk onbewezen verband wordt geteld hoeveel voorouders erachter zitten. De zwaarste gaat eerst.'],
    ['question', 'Houdt de schakel het?', 'Met de drie toetsen, en met akten over hetzelfde huis of hetzelfde stuk land.'],
    ['good', 'Schakel is onderbouwd', 'Alles erachter wordt daarmee ook zekerder.'],
    ['warning', 'Blijft waarschijnlijk', 'Achter deze schakel wordt niets toegevoegd.'],
    ['bad', 'De lijn gaat eraf', 'Een kortere lijn die klopt is meer waard.'],
    ['step', 'Ga naar het einde van de lijn', 'Alleen als elke stap tot daar bewezen is.'],
    ['question', 'Noemt een akte de ouders?', 'Van voor ongeveer 1600 zijn er meestal geen doopboeken. Dan helpen verkopen, erfenissen en renten, en namen als Jan Peter Aarts: Jan, zoon van Peter, zoon van Aart.'],
    ['good', 'Voorouder erbij', 'Daarna begint dezelfde vraag opnieuw, een generatie verder terug.'],
    ['end', 'Stop en noteer', 'In het verslag staat waar gezocht is en wat niet lukte.'],
  ], [[1, 2], [2, 3, 'ja'], [2, 4, 'niet te zeggen'], [2, 5, 'nee'], [3, 6], [6, 7], [7, 8, 'ja'], [8, 7], [7, 9, 'nee'], [4, 9], [5, 9]]),
  tak: flow('Eén tak', 'Voor één familienaam, één dorp of de kant van één overgrootouder.', 'stamboom-tak', [
    ['start', 'Baken de tak af', 'Bij wie begint hij, en wie hoort erbij?'],
    ['step', 'Leer de plaats kennen', 'Welke boeken zijn er nog, vanaf welk jaar, en wat is alleen als scan te lezen?'],
    ['step', 'Maak een lijst van echtparen', 'Iedereen in die plaats met dezelfde achternaam.'],
    ['question', 'Hoort dit paar bij de familie?', 'Twee families met dezelfde naam zijn pas één familie als een akte dat zegt.'],
    ['good', 'Werk het gezin uit', 'Huwelijk, kinderen, getuigen, huis, land en beroep.'],
    ['bad', 'Geen familie', 'De reden komt in het verslag.'],
    ['warning', 'Zet apart', 'Tot er een akte is die het beslist.'],
    ['question', 'Zijn er nog paren over?', 'Een paar dat nergens past, wijst vaak op een fout.'],
    ['end', 'Beschrijf waar de tak ophoudt', 'De boeken zijn op, de familie kwam van elders, of er zijn twee kandidaten over.'],
  ], [[1, 2], [2, 3], [3, 4], [4, 5, 'ja'], [4, 7, 'onbekend'], [4, 6, 'nee'], [5, 8], [7, 8], [6, 8], [8, 4, 'ja'], [8, 9, 'nee']]),
  dieper: flow('Dieper graven', 'Voor één persoon of echtpaar: om het leven te leren kennen, of om bewijs te vinden dat het doopboek niet geeft.', 'stamboom-dieper', [
    ['start', 'Zet alles op volgorde', 'Leeftijd, woonplaats, kinderen en partner, van geboorte tot overlijden.'],
    ['question', 'Waar zit een keerpunt?', 'Bij elke grote verandering in een leven werd vaak iets opgeschreven.'],
    ['step', 'Voogden en erfenis', 'Bij een overlijden, en vlak voor een tweede huwelijk. Hier staan vaak alle kinderen bij elkaar.'],
    ['step', 'Borgbrief', 'Wie verhuisde, nam soms een brief mee van de vorige woonplaats. Daar staat vaak de geboorteplaats in.'],
    ['step', 'Notaris en schepenbank', 'Bij de koop van een huis, een lening of een ruzie over land.'],
    ['step', 'Lees de hele akte', 'Ook de getuigen, de buren, de leeftijden en wie niet kon schrijven.'],
    ['question', 'Bewijst dit een verband?', 'Een naam met de relatie erbij is bewijs. Een losse naam is alleen een spoor.'],
    ['good', 'Verband is beter bewezen', 'De ouders, partner of kinderen krijgen er een bron bij.'],
    ['end', 'Vul het leven aan', 'In het dossier staat het leven dan stap voor stap, met bij elke stap de bron.'],
  ], [[1, 2], [2, 3, 'overlijden'], [2, 4, 'verhuizing'], [2, 5, 'koop of schuld'], [3, 6], [4, 6], [5, 6], [6, 7], [7, 8, 'ja'], [7, 9, 'nee'], [8, 9]]),
  'broers-zussen': flow('Broers en zussen', 'Om een gezin compleet te maken. De akten van een broer of zus bewijzen soms wie de ouders waren.', 'stamboom-broers-zussen', [
    ['start', 'Bepaal de jaren', 'Van het huwelijk tot de moeder ongeveer 48 was, of tot een van de ouders overleed.'],
    ['step', 'Zoek op beide achternamen', 'De naam van de vader en die van de moeder samen, op alle manieren gespeld.'],
    ['question', 'Steeds dezelfde moeder?', 'Een andere naam betekent een tweede huwelijk of een ander gezin.'],
    ['bad', 'Splits het gezin', 'Halfbroers en halfzussen krijgen alleen de ouder die hun eigen akte noemt.'],
    ['step', 'Zet de kinderen op volgorde', 'Er kwam ongeveer om de twee jaar een kind.'],
    ['question', 'Zit er een groot gat?', 'Meer dan drie jaar. Dan mist er misschien een kind.'],
    ['step', 'Zoek in de dorpen eromheen', 'En in de begraafboeken, want veel kinderen werden niet oud.'],
    ['step', 'Volg elk kind', 'Met wie trouwde het, waar woonde het en wat voor werk deed het?'],
    ['end', 'Vergelijk peetouders en erfenis', 'Een verdeling noemt vaak alle kinderen tegelijk. Peetouders waren vaak een oom of tante.'],
  ], [[1, 2], [2, 3], [3, 5, 'ja'], [3, 4, 'nee'], [4, 5], [5, 6], [6, 7, 'ja'], [6, 8, 'nee'], [7, 8], [8, 9]]),
  verhalen: flow('Verhalen', 'Voor wat je in een gewone stamboom niet leest.', 'stamboom-verhalen', [
    ['start', 'Kies bij wie je zoekt', 'Vaak iemand met een gat in het leven, of een opvallend beroep.'],
    ['step', 'Zoek in kranten en rechtspraak', 'En in akten van de notaris, want ook daar staan ruzies en afspraken in.'],
    ['question', 'Is het zeker dezelfde persoon?', 'Naam, plaats en leeftijd moeten kloppen, en liefst ook het beroep of de partner.'],
    ['bad', 'Niet gebruiken', 'Het blijft hooguit een spoor voor later.'],
    ['question', 'Is het een gevoelig verhaal?', 'Ook over iemand van eeuwen geleden wordt dit gevraagd.'],
    ['warning', 'Alleen voor familie', 'Op de openbare site staat dan dat er een smeuïg verhaal is. De tekst staat alleen in de volledige versie.'],
    ['good', 'Voor iedereen', 'Het verhaal komt in het dossier.'],
    ['end', 'Zet de bron erbij', 'Zodat iedereen die het leest, het kan nagaan.'],
  ], [[1, 2], [2, 3], [3, 5, 'ja'], [3, 4, 'nee'], [5, 6, 'ja'], [5, 7, 'nee'], [6, 8], [7, 8]]),
};
