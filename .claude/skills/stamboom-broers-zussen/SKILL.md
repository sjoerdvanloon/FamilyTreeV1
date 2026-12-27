---
name: stamboom-broers-zussen
description: Find all brothers and sisters of an ancestor, or all children of a couple, with their dates, partners and what became of them, and use them as proof for the parents. Use when the user says "broers en zussen", "alle kinderen van …", "ooms en tantes", "het hele gezin", "siblings", "complete the family", or when a parent link lacks evidence. Not for descendants who may still be alive without the user's yes.
---

# stamboom-broers-zussen

The whole family of one couple. Brothers and sisters are not decoration: their weddings, deaths and godparents prove the
parents more often than the ancestor's own records do.

Read the hard rules in `../stamboom-onderzoek/SKILL.md` first. They hold here too.

## 1. Draw the family's frame

From the wedding, or a year before the first child, up to the mother's 48th year or the death of one of the parents.
Children came about every two years. Write down the gaps of more than three years: a child is missing there, was born in
another village, or the couple is really two couples.

## 2. Find the children

1. Both surnames together: `npm run archive -- couple "Jansen|Bakker|1700-1735"`. Then the spellings of both.
2. By the father's first name in the place: `npm run archive -- baptism "|Jansen|Peter|1700-1735|place"`. It also shows other
   couples with that name, and those have to be told apart.
3. The next villages, for the gaps.
4. Burials of "a child of". Often without a name, but with a date. It explains why a name is given twice.
5. Weddings and deaths of each child. After 1811 the death record names the parents again.

## 3. One couple or two?

- The mother's name has to fit in every record. A different one means a second marriage, or somebody else.
- Two children baptised within nine months of each other belong to two mothers.
- The same first name twice: the first child died, or it is another family. Look for the burial.
- Half brothers and sisters: link each child only to the parent its own record names.

## 4. Let them speak for the parents

- Godparents: list them per child with their relation. The same people around all children tie the family together. A
  brother or sister of the ancestor as godparent at the ancestor's own children is one of the three tests in
  `../stamboom-onderzoek/references/bewijs.md`.
- Names: the first children were often named after grandparents. That helps, and never proves.
- A division of an estate names all children at once. Compare it with your list. Somebody missing had died, or does not belong.

## 5. Record and close

Everybody becomes a person with links to both parents and the baptism as a reason, graded by itself: the ancestor's proof is
not the brother's. Add what became of each: partner, place, trade, death, or "died young".

**Living people:** brothers and sisters of the last three generations, and their children, may be alive. Put them in only
when the user gives them, and never search for them outside the tree.

Close the round as `stamboom-onderzoek` step 3 says. Report per couple: how many children, how many grew up, and which gaps
are left.
