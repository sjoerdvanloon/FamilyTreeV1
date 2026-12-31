---
name: stamboom-lange-lijnen
description: Make the longest lines of a family tree longer and firmer. Finds the weak link that carries most ancestors, tests it, repairs or removes it, and only then looks for parents at the end of a proven line. Use when the user says "lange lijnen", "maak de lijnen langer", "oudere lijnen", "stabielere lijnen", "hoe zeker is deze lijn", "oldest ancestors", "longest line", or asks how far back a tree really holds. Not for a whole generation (stamboom-onderzoek) or one family (stamboom-tak).
---

# stamboom-lange-lijnen

A line is as strong as its weakest link. Twenty generations behind a link that is only likely are twenty generations of
somebody who may not be family. So: firm first, longer second.

Read the hard rules in `../stamboom-onderzoek/SKILL.md` and the tests in `../stamboom-onderzoek/references/bewijs.md` first.
They hold here too.

## 1. Measure

`npm run tree -- lines --tree <folder>` shows, for every great-grandparent, the longest line and up to which generation it
is proven, and then the first weak link of each line with the number of ancestors it carries. Keep that output: the round
is judged against it.

Pick about ten links from the top. Two thirds of a round goes to weak links, one third to the ends.

## 2. Firm: test the weak links

For each link, run the three tests at once:

`npm run archive -- link "child|partner's surname|father|mother's surname|year of birth|place" --tree <folder>`

| What it shows | What to do |
| --- | --- |
| Own wedding names the father, no rival, family as witnesses | Open those records. When they say so: grade A, with each test as its own reason |
| Two of the three | Stays B. Write down which test failed, and look for a deed (`stamboom-dieper`) |
| Another father in the own wedding | Set the link to `refuted`, and say what falls away behind it |
| A rival with the same name | Follow the rival: a wedding, a death or children elsewhere rules them out or in |
| Nothing at all | Search without the place: the person may come from somewhere else. A surety letter (*borgbrief*) or the wedding entry often names the place of birth |

**A link that breaks is a result.** Take the line off, keep the link as `refuted`, and tell the user first. A shorter
line that is right is worth more.

## 3. Longer: only behind a proven end

Take ends whose whole path is proven. In this order:

1. The name itself: *Jan Peter Aarts* names a father and a grandfather.
2. Deeds about property that stayed in the family. The same house, meadow or yearly rent, sold or divided a generation
   later by "children of", ties generations together where no church book exists.
3. Divisions of an estate, guardians' accounts, the widow with her guardian: they name all children at once.
4. Neighbouring plots in two deeds, with the same owners around them.

Before about 1600 there are no baptisms to lean on. Two deeds that name the same person need more in common than a name:
the partner, a plot, a brother or the trade.

When a new ancestor turns out to be in the tree already, do not make a second person: link to the one that is there. Somebody
who is an ancestor twice stands in two places by itself. Look twice at such a find, because it is also how two namesakes
get mixed up.

Count the years on every new step. Less than about eighteen or more than about fifty between a mother and her child, or two
generations within forty years, means that a generation is missing or that two people became one.

Stop at an end when the deeds before it only give the name. Record what was searched, and take the next line.

## 4. Close

- Close the round as `stamboom-onderzoek` step 3 says.
- Run `lines` again and report the difference in plain words: which line is now proven how far, which links went from likely
  to proven, what broke, and which ends grew. Never report only the number of generations.
- Say what the line rests on: originals, indexes, or somebody else's summaries.
