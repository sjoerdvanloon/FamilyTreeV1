# Sources, in the order of the worklist

Written for the Netherlands, with the experience of one large tree in Noord-Brabant. For another region or country, first
find out: when civil registration began, how long it is closed, which archives have indexes, and which church kept the
books. Add what you learn here.

## When civil records open

| Record | Public after |
| --- | --- |
| Birth | 100 years |
| Marriage | 75 years |
| Death | 50 years |

Indexes follow each year in January. A step that failed because a record is still closed gets the result `unavailable`
with the year it opens; then it stays on the list.

## The steps

| Step | What it gives | Where | Command |
| --- | --- | --- | --- |
| `family-papers` | Dates and names of the last hundred years | At home; the oldest relatives | |
| `marriage` | Both sets of parents, ages, occupations. The annexes (*huwelijksbijlagen*) hold birth extracts and death records of the parents | Civil registration from 1811 (parts of the south earlier); annexes at the regional archive and FamilySearch | `couple` |
| `own-records` | Birth with parents and witnesses; death with parents, partner and age. The informant of a death can be a neighbour who did not know | Civil registration | `deeds` |
| `children-records` | The parents again, named by somebody else at another time. The best check on a link | Deaths and weddings of all children, not only the ancestor | `couple` |
| `population-register` | The whole household, exact birth dates, moves, occupations, religion | From about 1850; family cards and person cards in the 20th century | `deeds` |
| `card-and-press` | Birth and death, partner, often the parents, a face | Memorial card collections, Delpher, local history societies | `cards` |
| `siblings-and-witnesses` | Godparents are mostly relatives. The set of children, and who they are named after, tells families with one name apart | Baptisms of all children of the couple | `baptism` |
| `church-books` | Baptism, wedding and burial before 1811 | Church books (DTB) at the regional archive; many indexed, scans more often than indexes | `baptism` |
| `court-and-notary` | Deeds that say "children and heirs of": guardians, division of an estate, sale of a house. Often the only proof before 1750 | Orphan chamber, aldermen's court (*schepenbank*), notaries | `deeds` with a surname and place |

A child's death or wedding, a guardian's account or an inheritance raised far more links from likely to proven than
another search in the baptism books. Do these in the first round of a person, not when everything else has failed.

## Searching Open Archieven

- `~Jansen` finds names that sound alike; `Jansen & Bakker` finds both in one record; `Jan Jansen 1700-1720` limits years.
- Not everything is in it. An empty result is "not in this index", not "does not exist". Say it that way.
- One record is often indexed by two archives. That is one source, not two.
- Memorial card entries can come without a picture. Ask for a scan only through the user.

## Names in old records

- Latin and French first names: Joannes and Jean are Jan, Theodorus is Dirk, Egidius is Gielis or Dielis, Aegidia Jilleke,
  Judocus is Joost, Godefridus is Govert, Arnoldus is Aart or Nol, Petronilla is Pieternel.
- Before about 1700 a surname can be missing: *Jan Peter Aarts* is Jan, son of Peter, son of Aart. The second name is then
  the father's first name, and that is evidence.
- A surname can change to a farm, a trade or a nickname within one life. Keep each form in `alsoKnownAs`.
- ij/y, c/k/ck, g/ch, s/z, f/v, ae/aa, -s and -sen at the end are the same name.
- A child who died often gives its name to the next one. Check for an early burial before taking a baptism as the ancestor's.
