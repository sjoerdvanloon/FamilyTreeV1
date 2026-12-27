# Weighing a parent link

## Which grade

| What there is | Grade |
| --- | --- |
| A record about the adult names the parents: own wedding, own death, guardians, inheritance | A |
| The child's own birth, wedding or death record names this couple, and age, place or occupation fit them | A |
| A baptism fits and passes the three tests below | A |
| A baptism fits by name, place and year, and the wedding names only the father's first name | B, with both as reasons |
| A baptism fits and it is the only one of that name in the village and the years around it, and a godparent returns as witness later | B |
| A baptism fits by name and year | Candidate, C |
| A published genealogy says so, without its source | Candidate until you have seen the record it used |
| The family says so | F |

"A" is for the link, not for the person. Somebody with a perfect birth record can still hang on the wrong child.

## The three tests: when a fitting baptism becomes proof

Before civil registration most links start as a baptism that fits. It becomes an A when **all three** hold:

1. **The adult's own record names the father.** The wedding, often the one before the aldermen, writes the father's first
   name inside the name: *Willem Pietersse*. A deed about the adult does the same.
2. **No rival.** All baptisms of that name in the place and the years around it were looked at, and only this couple fits.
   Another couple whose father has the same first name counts as a rival too, until its children were looked through, none
   of them has this name, and the witnesses of test 3 belong to the first couple and not to them.
3. **The families meet later.** A brother or sister, or a proven relative of the mother, is witness at the adult's own
   wedding or children's baptisms, or stands in a deed with them. Only the mother's surname is too little.

Something that speaks against it, such as a marriage at seventeen or an age that is five years off, keeps it at B even then.

`npm run archive -- link "child|partner's surname|father|mother's surname|year of birth|place"` looks for all three. It
finds the records; reading them and deciding stays your work. Two of three stays B, with a note of the test that failed.
"No rival" holds only for what is indexed: check whether church books are missing in those years, and the next villages.

The mother is proven by the same baptism only when the father had one wife in those years.

## Before a likely link is accepted

1. Are there others of that name in this place and the next villages, in the same years? Write down how they were ruled out.
2. Did the baptised child die young?
3. Does the age at marriage and at death fit? Ages in old records are off by a few years; five or more needs a reason.
4. Are the couple's children named after these parents? It helps, and it never proves.
5. What would refute this? Look for that: a wedding or death of the candidate elsewhere, another father's name in a deed.

Two reasons must be independent. Two indexes of one record are one reason. So are a genealogy and the record it copied.

## When records contradict each other

- The one made closest to the event, by somebody who was there, weighs most: a baptism over an age at death.
- An index against its scan: the scan. Note the mistake with the source, so it is not "corrected" back.
- A deed that divides an inheritance outweighs a baptism that merely fits. A line once followed a fitting baptism in one
  village for several rounds, until the orphan chamber named another father.
- Not settled: keep both. The accepted one gets the lower grade, the other stays a candidate, and the report says so.

## Half brothers and sisters, recognition, adoption

- Somebody who married twice: link each child only to the parent its own record names.
- A father who recognised a child at his wedding is a `legal` parent. That is not proof of birth.
- `adoptive`, `step` and `foster` are links too, but they do not carry the pedigree.
