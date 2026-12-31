# Your first evening

You need [Node.js](https://nodejs.org) 24 or newer, git, and an AI assistant that can read skills, such as Claude Code. No account at an archive is needed.

1. **Look at the example.** `npm ci`, then `npm run dev`, and open http://localhost:4190. The family is made up. Read **Werkwijze** first: it shows how a round runs.
2. **Collect what the family has.** Family record books, memorial cards, birth and wedding papers, photos with names on the back. The archives keep the last hundred years closed, so the first three generations come from this pile and from the oldest relatives.
3. **Make your own tree, outside this repository.**

   ```powershell
   npm run tree -- new C:\code\FamilyJansen --title "Familie Jansen" --given Kim --surname Jansen --sex f
   ```

   Make that folder a **private** repository. It will hold people who are alive.
4. **Start the first round.** Open this folder in your assistant and say: "Begin een stamboom voor mij in C:\code\FamilyJansen. Dit weet ik al: …". It asks once how far you want to go and who may see it.
5. **Look at what came out.** `npm run dev -- --tree C:\code\FamilyJansen`. Open a few people and read why each parent is accepted.
6. **Go on, one kind of round at a time.**

| When | Say |
| --- | --- |
| The first weeks | "Ga door met de volgende generatie" |
| Four or more generations stand | "Zoek alle broers en zussen van …" |
| A parent stays "Waarschijnlijk" | "Zoek dieper naar …" |
| A line goes far back | "Maak de lange lijnen steviger, en dan pas langer" |
| It gets dull | "Zoek leuke verhalen" |

## What saves the most time

- **Finish a generation first.** One wrong parent makes everybody behind it wrong, and you find out months later.
- **A name is never proof.** Two people with one name in one village is normal.
- **A line that breaks is a result.** Keep what was ruled out, so nobody looks again.
- **Watch the proven depth, not the number of people.** It is on the page Onderzoek.
- **Keep the good stories.** What is too sensitive for everybody goes in `privateStory`: the family reads it, the public site only says there is one.

## Before you publish

Only `npm run build -- --tree <folder>` makes a version for others, in `<folder>/out/public`. Read [who is hidden](../README.md#who-is-hidden) first, and ask relatives before anything about people who are alive goes online.
