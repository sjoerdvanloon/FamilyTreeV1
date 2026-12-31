# FamilyTree

A data contract, a site and research skills for a family tree. No family data in this repository, ever.

## Commands

- `npm run check`: typecheck, lint, tests, the contract check and the public build of the example. This is the only gate.
- `npm run dev`: the example, or another tree with `-- --tree <folder>`, at http://localhost:4190.
- `npm run tree -- check | worklist | lines | round | new` and `npm run archive -- …`: see the README.

## Architecture

- `contract/`: the schema and its explanation. `src/contract.ts` has the same in types; a test compares the words.
- `src/`: pure functions on a tree, no files: `validate` (shape and rules), `privacy` (the public version), `model` (family questions, the pedigree), `worklist` (order of sources, the gate per generation), `lines` (how far each long line is proven), `depth` (the tree in one figure, also per round), `know` (what is known of somebody and how sure), `pedigree` (where the boxes stand), `method` (the flowcharts), `timeline`, `dates`.
- `scripts/`: files and the command line. `build.ts` strips the types and copies SjoerdUi and Mermaid; there is no bundler. A new file of `src/` that the site uses goes in its list `SHARED`.
- `site/`: one file per page, `app.ts` for the address and the tabs, `data.ts` for how a person or a link looks, `zoom.ts` for the drawing. They show `data/tree.json` and decide nothing about privacy.
- `research/`: the client of Open Archieven, comparing names, and `link` (the three tests on one parent link). Answers are cached outside every repository.
- `.claude/skills/`: how the research is done. `stamboom-onderzoek` holds the hard rules and the references; the five smaller skills point to them and never repeat or change them. A kind of round has a skill and a flowchart in `src/method.ts`: change both.
- Shared modules: SjoerdUi and its Viz package on the site, HealthKit for `version.json`. The architecture of all apps is in [ArchitectureV1](https://github.com/sjoerdvanloon/ArchitectureV1).

## Delivery workflow

A branch, a PR, `npm run check` green on this computer, then merge.

## Deploy

Not deployed. Only a tree's `out/public` may be published, from that tree's own repository. `out/full` holds people who are alive and stays on this computer.

## User requirements

- **No family data here,** also not in a test, an example, a commit message or an issue. The family in `example/` is made up.
- **The privacy filter fails closed.** Unknown counts as alive. Never weaken it to get a build through, and give a change to it a test.
- **Proof before length.** The rules in `src/validate.ts` and the order in `src/worklist.ts` come from the retrospective on 36 rounds of FamilyArchive (23 December 2026). Change them together with the skill.
- **A sensitive story is moved, not left out:** `privateStory` with a hint in the public version, `privateNote` without one.
- The site is in Dutch; code and documentation are in English.
- FamilyArchive keeps its own data format. Do not convert it without the owner asking.

<!-- repokit:start d6f8b6f2 (written by RepoKit; change it there, not here) -->
## The shared standard

What holds in every repository is in ArchitectureV1. Read it there; it is not repeated here.

- [Rules](https://github.com/sjoerdvanloon/ArchitectureV1/blob/main/docs/Rules.md): reuse a shared module before writing one, releases, settings and secrets, data budget.
- [Integration matrix](https://github.com/sjoerdvanloon/ArchitectureV1/blob/main/docs/Integration-Matrix.md): which app uses which module.
- [Reference setup](https://github.com/sjoerdvanloon/ArchitectureV1/blob/main/docs/Reference-Setup.md): the baseline this repository is measured against.
- GitHub Actions is off: the local `npm run check` is the gate. Say "local checks only", never that CI is green.
<!-- repokit:end -->
