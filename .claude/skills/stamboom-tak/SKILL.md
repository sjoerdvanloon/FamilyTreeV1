---
name: stamboom-tak
description: Work out one branch of a family tree completely - one family name, one great-grandparent's side or one village - with everybody in it, where they lived, what they did and how they connect. Use when the user says "zoek deze tak uit", "de kant van …", "alles over de familie …", "een andere tak", "work out this branch", or points at one part of the tree. Not for the longest lines (stamboom-lange-lijnen) or one person (stamboom-dieper).
---

# stamboom-tak

One branch, from the nearest person to the oldest, until it reads as the history of a family and not as a list of names.

Read the hard rules in `../stamboom-onderzoek/SKILL.md` first. They hold here too.

## 1. Mark it out

- Say in one sentence which person the branch starts at and what belongs to it. If the user showed a picture or a name that
  fits two places in the tree, ask which one. Two branches with one surname are not one family until a record says so.
- `npm run tree -- worklist p12 --tree <folder>` for each ancestor in it gives the steps that are still open.
- Look at what is already refuted or tried. Do not search it again.

## 2. Learn the place first

Before the first name search, find out for the place or places of this branch:

1. Which church books, orphan chamber, court and notary records are left, and from which year.
2. What is indexed, what only exists as scans, and what is closed.
3. Who else has the surname there. List the couples with it, per twenty years. This list decides later who is who.
4. Whether the local history society has transcriptions or summaries of deeds. They often reach a century further back.

Put what you learn in the tree's own notes, so that the next round starts with it.

## 3. Work it out, nearest first

Per couple, all at once: wedding, every child's baptism with its witnesses, the weddings and deaths of the children, burials,
and deeds with both surnames. Use `archive -- couple`, and `stamboom-broers-zussen` for the children.

Then per person: where they lived, what they did, what they owned. A branch without homes and trades is half done.

Work with the whole couple list from step 2. Give every couple in it a place: in the branch, related, or not related, with
the reason. Couples that are left over are the most likely place for a mistake.

## 4. Where the branch stops

For each open end say which it is: the records stop, the scans are not indexed, the family came from elsewhere, or two
candidates are left. Name what would settle it, such as one inventory number to look through or an archive visit.

## 5. Close

Close the round as `stamboom-onderzoek` step 3 says. Tell the story of the branch in a few sentences: where they came from,
what they lived on, where the branch moved. Every sentence of it rests on a source in the tree.
