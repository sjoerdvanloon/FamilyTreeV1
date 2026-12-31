---
name: stamboom-dieper
description: Dig deep on one person or couple in a family tree - orphan chamber, guardians, notary, aldermen's court, estates, taxes, population register, military and trade records - to find a life, and proof that indexes of baptisms and weddings do not give. Use when the user says "meer informatie over …", "zoek dieper", "weeskamer", "wat deed hij voor werk", "waar woonden ze", "is er echt niets bekend over …", "find out more about this ancestor", or when a parent link stays likely after the usual searches. Not for a whole branch (stamboom-tak).
---

# stamboom-dieper

One person or couple, every kind of record. This gives two things: a life instead of two dates, and often the proof that
the church books could not give.

Read the hard rules in `../stamboom-onderzoek/SKILL.md` first. What each kind of deed holds is in
`../stamboom-onderzoek/references/akten.md`.

## 1. Make the timeline and look at the holes

Put everything that is known in order of time: age, place, children, partner. The holes and the turning points say where a
record must have been made:

| Moment | Record that was probably made |
| --- | --- |
| A parent dies and children are under age | Guardians, the orphan chamber's account, an inventory of the house |
| A widow or widower marries again | A deed that settles what the first children inherit, just **before** that wedding |
| The last parent dies | Division of the estate, with all children and their husbands |
| Moving to another village | Surety letter (*borgbrief*), with the place of birth; citizenship |
| Buying, selling, borrowing | Aldermen's court; neighbours are named as well |
| Being poor | Poor relief accounts, settlement disputes |
| Aged about twenty, 1811 and later | Militia, with height and trade |
| Living there in a census or tax year | Head tax, hearth tax, population register |

## 2. Search by the event, not only by the name

- Years first: the two years around each death and before each second wedding.
- Then by the partner, the sons-in-law and the guardians. A deed is often indexed under them.
- By the father's name instead of the surname, and by the name of the house or farm.
- Not indexed, but scans are online: find the inventory of the right years, and read the table of contents of the register.
  Keep to the archive's rules. When a site refuses automatic reading, say so and give the user the link and the page.

## 3. Read the whole deed

Take from it: everybody named and how they are related, who had already died, who could not sign, where the plot lay and who
lived next to it, trades and ages. A guardian on the father's side and one on the mother's side are usually an uncle each.

**A name with its relation in a deed is evidence. A name in an index without the relation is a lead.** Say which it is.

## 4. What not to publish by itself

Violence, crime, bankruptcy and birth outside marriage are often the liveliest finds. Do not drop them: put the story in
`privateStory`, also for somebody from 1650. The full version tells it, the public one only says that there is one. Illness,
cause of death and war records go in `privateNote`, which leaves no trace. Ask the user before anything of either goes in a
public text. If the parentage itself is in the sentence, keep to the parentage. More in `stamboom-verhalen`.

## 5. Close

Write the person's `summary` as a short life in plain words, each fact with its source. Then see what the deeds did for the
links: raise what is proven now, refute what does not fit. Record every step you tried in `searches`, also the empty ones.
Close the round as `stamboom-onderzoek` step 3 says.

"Nothing found" is an answer too. Say where was looked, what is lost or closed, and what an archive visit could still give.
