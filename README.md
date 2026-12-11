# Trivia Time

A family trivia game for 1–8 players sharing one device, built with React, TypeScript, and Vite. The current library contains **4,995 questions in 12 categories**, including **510 newly written questions** with explanations. This update also removes duplicate and ambiguous entries and corrects existing questions.

## Play

1. Choose a five-question **Quick solo game**, or set up 1–8 players with names, colors, and ages.
2. Tap categories in the grid, then choose **5, 10, 20, 30, or 50 questions per player** and a challenge level. Setup shows the available question count and estimated game length. On phones and tablets, the bottom bar keeps Start and a shortcut to game options within reach.
3. Answer or skip a question. Read the correct answer and its explanation when available, then press **Next question** or **Next player**. There is no timer or automatic advance. Multiplayer turns have a “Pass the device” screen before revealing the next question.
4. Pause and return home whenever needed. **Resume saved game** returns to the same question, including an answer or skip whose feedback is still open.
5. See final scores and ties, review missed/skipped questions or the full recap, filter by player, and start a rematch with the same setup or change settings.

The interface prioritizes portrait phones and tablets, with large touch targets, readable answers, safe-area spacing, and compact setup controls. It also supports keyboard navigation, focus transitions, reduced motion, and browser zoom. The production PWA caches its assets and question packs for offline play after a successful online load.

## Question library

| Category | Questions |
| --- | ---: |
| Animals | 497 |
| Pokémon | 510 |
| Prehistoric | 534 |
| Comics | 305 |
| Disney | 418 |
| Mario | 405 |
| Star Wars | 401 |
| Minecraft | 343 |
| Dragon Ball Z | 360 |
| Bible | 392 |
| Greek Mythology | 360 |
| Harry Potter | 470 |
| **Total** | **4,995** |

The Harry Potter category contains **470 questions** covering characters, adventures, Hogwarts, houses, spells, and creatures. Greek Mythology includes **60 Percy Jackson questions**, identified by their wording and `topic: "Percy Jackson"`; these remain separate from classical mythology in the question text. Counts are generated from the JSON files in the app, so the UI updates as content changes.

## Difficulty and question reuse

- **Easy, Medium, or Hard** uses only questions at the selected level.
- **A little of everything** targets 40% easy, 40% medium, and 20% hard, rounded to the selected game length.
- **Adjust for each player's age** overrides the fixed level. Younger players receive more easy questions; the target mix changes by age bracket in `src/hooks/useGameLogic.ts`.

The engine deals questions in turn order, balances selected categories where the available questions allow it, and shuffles answer choices while preserving correctness. Legacy choices that depend on their position retain their order.

Questions do not repeat across the game until the eligible bank is exhausted. Afterwards, the engine prefers questions that the current player has not seen and always fills every player's quota. Fixed difficulty stays at that level even when reuse is required; mixed and age-based modes can use another difficulty when the preferred pool runs low. Setup warns when the requested total exceeds the eligible bank. Add categories or shorten the game to avoid repeats.

## Saving and privacy

Valid player/settings preferences use `localStorage` key `trivia-time-preferences-v2`. The active game, dealt questions, score history, and pending answer use `trivia-time-session-v2`. These saves stay in the current browser on the current device; they are not account-based or synchronized across devices.

Starting another game replaces the active save. Finishing a game clears it. Restored saves are checked against the current question bank and must have valid configuration, turns, answer history, and scores; invalid or obsolete saves are discarded.

If browser storage is blocked or full, play continues in memory. The pause dialog explains that the tab must stay open and that refreshing or closing it will lose progress. Clearing the site's browser data also removes preferences and saved games.

## Run and verify

Use Node.js 22.12 or newer and install the locked dependencies with `npm ci`, then use:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server; use the local URL it prints. |
| `npm run build` | Validate the question banks, run TypeScript checks, create the production PWA, and include the Azure hosting config in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm test` | Run engine/session tests, then validate all question files. |
| `npm run validate:questions` | Run question-bank structural validation only. |

The tests cover full games up to eight players × fifty questions, exhausted pools, fixed and age-based difficulty, category balance, answer shuffling, scoring, turn rotation, ties, immutable updates, save/restore, and invalid or unavailable storage.

The question validator checks IDs, duplicate normalized prompts, category/file agreement, difficulty values, four distinct options, answer-index bounds, and optional metadata. **Structural validation does not establish factual accuracy or catch every semantically repeated question.** Review question wording, source material, and distractors separately when editing content.

For hosting and Azure Static Web Apps setup, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Maintain the content

Question packs live in `src/data/*.json`. Each file contains an array of questions:

```json
{
  "id": "greekmythology_example_0001",
  "category": "greekmythology",
  "difficulty": "easy",
  "topic": "Percy Jackson",
  "question": "In Percy Jackson, who is Percy's godly parent?",
  "options": ["Zeus", "Poseidon", "Apollo", "Hermes"],
  "answerIndex": 1,
  "explanation": "Percy is the son of Poseidon, the Greek god of the sea."
}
```

`topic` and `explanation` are optional; include a short, useful explanation for new questions. IDs must be globally unique, `category` must match the JSON filename, difficulty must be `easy`, `medium`, or `hard`, and `answerIndex` is zero-based. Use exactly four distinct, plausible choices with one unambiguous answer. Avoid “all of the above,” answer-letter references, and repeating a fact with only minor rewording. Specify the book, film, game, version, or myth tradition when the answer depends on it.

To add a category:

1. Create its JSON pack with questions at all three difficulties.
2. Add its identifier to `Category` in `src/types/index.ts`.
3. Import and register the pack in `src/data/categories.ts`, including its name, icon, description, and group. This central registry supplies the category picker, question counts, and engine.
4. Run `npm test` and `npm run build`, then play the pack and review its facts and answer explanations.

### Sources for fact checks

Use primary material and official references, and distinguish adaptations or game versions when they differ:

- [Harry Potter official encyclopedia](https://www.harrypotter.com/fact-file) — characters, places, spells, creatures, and magical objects.
- [Rick Riordan's character directory](https://rickriordan.com/characters/) — Percy Jackson and related series; consult the relevant novel for scene-specific details.
- [Official Pokémon Pokédex](https://www.pokemon.com/us/pokedex) — Pokémon profiles and types.
- [Nintendo's official Super Mario site](https://mario.nintendo.com/) — characters and individual games.
- [Minecraft's official mob guide](https://www.minecraft.net/en-us/article/minecraft-mobs) and [update history](https://www.minecraft.net/en-us/updates/minecraft-updates-timeline-and-evolution) — mechanics and version context.

These are maintenance references, not a claim that every existing question has been independently fact-checked against them.
