# FamilyTree

The starting point for a family tree of anybody: a data contract, a site and the skills to do the research with an AI assistant. **This repository holds no family data.** Every tree is a folder of its own, in a private repository of its own.

| Part | Where |
| --- | --- |
| The data contract | [contract/README.md](contract/README.md), [family-tree.schema.json](contract/family-tree.schema.json) |
| The research skills | [.claude/skills/](.claude/skills/), see below |
| The site | [site/](site/), see below |
| Your first evening, step by step | [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md) |
| Searching Open Archieven | [research/](research/) |
| A fictional family to look at | [example/](example/) |

## A new tree

```powershell
npm ci
npm run tree -- new C:\code\FamilyJansen --title "Familie Jansen" --given Kim --surname Jansen --sex f
npm run tree -- worklist --tree C:\code\FamilyJansen
npm run dev -- --tree C:\code\FamilyJansen
```

`worklist` says what to do next. Without `--tree` every command uses the fictional family.

## The site

| Page | What it shows |
| --- | --- |
| Boom | The ancestors as a fan, as a tree to zoom and drag (wheel, two fingers, keys, full screen), or per generation |
| Personen | Everybody, to search, filter, sort and group: who has no proven parents, who misses a date, who has a story |
| Lange lijnen | How far each line goes back and up to where it is proven, one line step by step, and the weak links that carry most |
| Levenslijnen | Who lived at the same time |
| Onderzoek | The proven depth after every round, what to do next, what was ruled out |
| Werkwijze | Flowcharts of how each kind of round runs |
| Bronnen | Every source, by kind and by what was really read of it |

Everybody has a row of icons: birth, death, parents, partner, children, work and place, each with how sure it is.

## The research skills

Open this folder in Claude Code and ask in your own words, in Dutch or English. You need [Node.js](https://nodejs.org) 24 or newer; the searches use the public index of Open Archieven and need no account.

| Skill | Ask for example |
| --- | --- |
| [stamboom-onderzoek](.claude/skills/stamboom-onderzoek/SKILL.md) | "Begin een stamboom voor mij", "ga door met de volgende generatie" |
| [stamboom-lange-lijnen](.claude/skills/stamboom-lange-lijnen/SKILL.md) | "Maak de oudste lijnen steviger en daarna langer" |
| [stamboom-tak](.claude/skills/stamboom-tak/SKILL.md) | "Zoek de tak Jansen uit Voorbeelddorp helemaal uit" |
| [stamboom-dieper](.claude/skills/stamboom-dieper/SKILL.md) | "Is er meer over deze overgrootvader te vinden, bijvoorbeeld bij de weeskamer?" |
| [stamboom-broers-zussen](.claude/skills/stamboom-broers-zussen/SKILL.md) | "Zoek alle broers en zussen van mijn betovergrootmoeder" |
| [stamboom-verhalen](.claude/skills/stamboom-verhalen/SKILL.md) | "Zoek leuke verhalen over de familie in de kranten" |

They share one standard of proof, [bewijs.md](.claude/skills/stamboom-onderzoek/references/bewijs.md), and one list of sources, [bronnen.md](.claude/skills/stamboom-onderzoek/references/bronnen.md). The sources are mostly Dutch, and strongest for Noord-Brabant.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The whole tree at http://localhost:4190, on this computer only |
| `npm run dev:public` | The same without people who may be alive |
| `npm run build` | The public version in `<tree>/out/public`. The only folder that may ever be published |
| `npm run tree -- check` | The contract, its rules and whether the last round is recorded |
| `npm run tree -- worklist [p12]` | What is open, nearest generation first |
| `npm run tree -- lines` | The longest lines, how far each is proven, and the weak links that carry most ancestors |
| `npm run archive -- link "Jan Jansen\|Bakker\|Peter Jansen\|Smit\|1743\|place"` | Tests one parent link: own wedding, rivals, witnesses |
| `npm run tree -- round "Title" --report "…"` | Records what a round added, for the timeline |
| `npm run archive -- couple "Jansen\|Bakker\|1780-1850"` | Searches Open Archieven; the other commands are at the top of [research/cli.ts](research/cli.ts) |
| `npm run check` | The gate of this repository |

## Who is hidden

The public version leaves out everybody unless the tree shows that they died, or lived 110 years ago. Unknown counts as alive. If a note, title or report still has the full name of a hidden person, the build stops and says where.

**What it cannot see:** a first name alone ("his son Piet"), a nickname that is not in `alsoKnownAs`, or a name inside a picture. A `privateStory` leaves one trace on purpose: the mark that there is a story. Use `privateNote` when even that is too much. Read the texts of recent generations and look at the pictures before publishing.

## Not in it yet

A map, GEDCOM import and export, printing, a version behind a sign-in, and a deployment. [FamilyArchive](https://github.com/sjoerdvanloon/FamilyArchive) has all of these in its own data format; take them from there when a tree needs them. FamilyArchive itself does not use this contract.

## Licence

[MIT](LICENSE): use it, change it and share it, as long as the copyright notice stays with it. The packages in [vendor/](vendor/) (SjoerdUi, SjoerdUi Viz and HealthKit) are [MIT too](vendor/LICENSE), in the versions that are here. Mermaid, which draws the flowcharts, is also MIT. The build copies these licences along; leave them in when you publish a site.
