# The data contract, version 1

A tree is a folder:

| File | What |
| --- | --- |
| `tree.json` | The tree, in the shape of [family-tree.schema.json](family-tree.schema.json) |
| `timeline.json` | What each round added. Written by `npm run tree -- round`, never by hand |
| `media/` | The pictures named in `tree.json` |
| `out/` | The built sites. Never in git |

## The records

| List | One record is |
| --- | --- |
| `people` | A person: names, sex, and `living` or `private` to hide them. No dates here |
| | `summary` is for everybody. `privateStory` is a lively story that only the full version tells: the public one says **that** there is one (`Smeuïg verhaal`), never what about. `privateNote` leaves no trace at all |
| `facts` | Something that happened: a birth, a wedding, a job, an address. It names everybody in it with a role, witnesses too |
| `links` | A parent or a partner, with the reasons for it. Proof belongs to the link, not to the person |
| `sources` | One deed, card or statement, and what was really read of it (`seen`) |
| `media` | A picture, with its text typed over |
| `searches` | One step of the worklist that was tried for one person, also when it found nothing |

Ids are numbers with a letter (`p12`, `f3`, `l7`, `s4`, `m1`): a name in an id would stay behind in the public version. Never reuse an id. The place in the pedigree (father 2n, mother 2n + 1) is worked out from the links and not stored.

## Dates

`1802-05-03`, `1802-05`, `1802`, `~1802` (about, ten years either way), `<1802` (in or before), `>1802` (in or after), `1800/1805` (between). Leave the date out when nothing is known.

## Grades

| Grade | Means | Needs |
| --- | --- | --- |
| `A` | Documented | A source that is not a family statement or somebody else's genealogy |
| `F` | Family statement | A source of kind `family` |
| `B` | Likely | A source; for a parent two reasons from two different sources |
| `C` | Tentative | Nothing, but nothing may be built on it |

The check can count sources, not read them. Whether a deed really names the parents stays the work of whoever writes it down.

## The status of a link

- `accepted`: in the tree.
- `candidate`: possible. Shown with the person, not in the tree.
- `refuted`: looked at and ruled out, with the source that shows it. It stays, so nobody looks again.

## What is checked beyond the shape

| Rule | Error when |
| --- | --- |
| `unique-id`, `reference`, `double-link`, `self-link`, `kind` | Ids and references are not right |
| `grade-a`, `grade-f`, `grade-b`, `two-reasons`, `refuted`, `search-found` | The evidence is not there |
| `built-on-guess` | Somebody has parents while their only link to a child is grade C |
| `two-parents`, `own-ancestor`, `parent-age`, `parent-dead`, `date` | The family is impossible |
| `media-file`, `round` | A picture is missing, or the changes are not recorded |

One warning: `scan`, for a proven link in the direct line of which only an index was read.

## Changing the contract

The schema, `src/contract.ts` and this page change together. A change that makes an existing `tree.json` invalid raises `schema` and comes with a script that converts the old version.
