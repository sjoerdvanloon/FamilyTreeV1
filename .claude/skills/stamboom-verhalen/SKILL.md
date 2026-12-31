---
name: stamboom-verhalen
description: Find the stories in a family tree - quarrels, court cases, bankruptcies, odd trades, brave or foolish deeds - in newspapers, court rolls and notarial deeds, make sure they are about the right person, and record them so that the sensitive ones are kept for the family instead of left out. Use when the user says "leuke verhalen", "smeuïge verhalen", "zoek in de kranten", "is er iets bijzonders over …", "interesting stories", "family scandals", or finds the people in the tree dull. Not for proof of a parent (stamboom-dieper).
---

# stamboom-verhalen

Dates make a tree, stories make people read it. Read the hard rules in `../stamboom-onderzoek/SKILL.md` first.

## 1. Choose where to look

Not everybody in turn. The chance is best with:

- somebody with a hole in the timeline, a second wedding within a few months, or a death far from home;
- an innkeeper, miller, skipper, bailiff, soldier, midwife or smuggler's village: they come before the court more often;
- an unusual surname, because a newspaper search on a common one gives hundreds of others.

Take ten to twenty people of different generations in one round, also recent ones who have died.

## 2. Where

| Source | What it gives |
| --- | --- |
| Newspapers | Accidents, theft, bankruptcies, sales of a farm, anniversaries, rewards. Search surname with village, not the first name |
| Court rolls and sentences | Fights, slander, debts, smuggling. Often indexed by the name of the accused only |
| Notary | Statements after a quarrel, promises of marriage, apprenticeships, odd wills |
| Prison and militia registers | Height, hair, scars, trade |
| Council minutes, poor relief | Who had to repair the road, who was sent back to the last village |

A newspaper of the last hundred years or so can name people who are alive. Do not search for the living, and leave every
living person in an article out of the text.

## 3. Is it the same person?

Name, place and age must fit, and also the trade, the address or the partner. A story about a namesake is worse than no
story: it sticks. Not sure: a lead in `searches`, not a story. Say what the record says: *accused of* is not *did*.

## 4. Where it goes

| What | Field | On the public site |
| --- | --- | --- |
| Everybody may read it | `summary`, or a fact with a note | The text |
| Lively but sensitive: a quarrel, a sentence, a bankruptcy, a child before the wedding | `privateStory` | Only the mark "Smeuïg verhaal", not what it is about |
| War records, illness, cause of death, or anything about somebody whose children are alive | `privateNote` | Nothing |

**Never leave a story out because it is sensitive, and never make it harmless.** Move it. The user decides whether it
becomes public. When you doubt between the last two rows, take `privateNote` and ask.

## 5. Write it

Three to six sentences: when and where, what happened, how it ended, and the source. In plain words, with one detail from
the record itself. No invented thoughts or weather.

## 6. Close

Record what was searched, also for the people about whom nothing was found. Close the round as `stamboom-onderzoek` step 3
says. Tell the user the two or three best ones in full, and which are only in the full version.
