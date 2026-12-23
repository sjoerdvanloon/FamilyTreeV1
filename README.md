# FamilyTree

The starting point for a family tree of anybody: a data contract, a barebones site and a research skill. **This repository holds no family data.** Every tree is a folder of its own, in a private repository of its own.

| Part | Where |
| --- | --- |
| The data contract | [contract/README.md](contract/README.md), [family-tree.schema.json](contract/family-tree.schema.json) |
| The research skill, `stamboom-onderzoek` | [.claude/skills/stamboom-onderzoek/SKILL.md](.claude/skills/stamboom-onderzoek/SKILL.md) |
| The site: fan, people, dossier, research, sources | [site/](site/) |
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

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The whole tree at http://localhost:4190, on this computer only |
| `npm run dev:public` | The same without people who may be alive |
| `npm run build` | The public version in `<tree>/out/public`. The only folder that may ever be published |
| `npm run tree -- check` | The contract, its rules and whether the last round is recorded |
| `npm run tree -- worklist [p12]` | What is open, nearest generation first |
| `npm run tree -- round "Title" --report "…"` | Records what a round added, for the timeline |
| `npm run archive -- couple "Jansen\|Bakker\|1780-1850"` | Searches Open Archieven; the other commands are at the top of [research/cli.ts](research/cli.ts) |
| `npm run check` | The gate of this repository |

## Who is hidden

The public version leaves out everybody unless the tree shows that they died, or lived 110 years ago. Unknown counts as alive. If a note, title or report still has the full name of a hidden person, the build stops and says where.

**What it cannot see:** a first name alone ("his son Piet"), a nickname that is not in `alsoKnownAs`, or a name inside a picture. Read the texts of recent generations and look at the pictures before publishing.

## Not in it yet

A map, GEDCOM import and export, printing, a version behind a sign-in, and a deployment. [FamilyArchive](https://github.com/sjoerdvanloon/FamilyArchive) has all of these in its own data format; take them from there when a tree needs them. FamilyArchive itself does not use this contract.
