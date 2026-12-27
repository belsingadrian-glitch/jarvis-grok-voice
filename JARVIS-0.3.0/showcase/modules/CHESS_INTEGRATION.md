# Chess experience integration

ChatGPT owns the final wiring. The preview already mounts `src/components/jarvis/ChessRoom.tsx` from `Desk`. The logic is plain modules under `showcase/modules/chess/` and does not add a brain, a voice route, or a credential.

## What is implemented

| Piece | Where | Status |
| --- | --- | --- |
| Diagram pieces and classic brown board | `public/chess/*.svg`, `workshop.mjs` `classic` + `diagram` | Done. Default. Cburnett, public domain. |
| Ten boards, six piece sets, presets, intensity | `workshop.mjs`, Themes tab | Done. Sets other than Diagram are original. |
| Piece glide, capture fade, drag-and-drop, rotating board, eval-bar ease | `ChessRoom.tsx`, `motion.mjs` | Done. Original timing, not a copy of Take Take Take. |
| Reduced motion | `prefers-reduced-motion` forces zero duration | Done. |
| Particle hint | `window` event `jarvis-particles` plus a local badge | Done. The 25k-particle renderer can listen; this module does not own it. |
| 32 Stockfish opponents | `bots.mjs` | Done. Estimated strengths are labeled estimates. Styles change which legal MultiPV line is played. JARVIS is full strength. |
| Brilliant / sacrifice rules | `classify.mjs`, `CHESS_CLASSIFICATION.md` | Done. Not the Chess.com algorithm. |
| Celebrations, including rook counter and original Wren figure | `celebrate.mjs` | Done. Original tones. No GothamChess footage or voice. Skippable. `blocksClock` is false. |
| Brilliant tracker, achievements, highlight PGN | `tracker.mjs` | Done. localStorage. |
| Music player | `playlist.mjs` | Done for session files. Volumes persist. No bundled commercial audio. Speech ducks music via `jarvis-speech`. |
| Chess.com public profile | `chesscom.mjs`, `src/lib/jarvis/chesspub.ts` | Done for the published-data API. Username only. Completed games from the latest archive month. Link to `https://www.chess.com/play`. |
| Local training arrows, threats, hint / eval / threats voice words | `train.mjs` | Done. English and Swedish. Local games and loaded PGN only. |

## Tests

From `showcase/modules`:

```
node --test test/chessx.test.mjs
```

Covers legal bot moves, different choices, book moves, sacrifice versus brilliant, smothered and back-rank mates, celebration cancel, tracker, themes, playlist, and public-profile parsing.

## How to call it

```js
import { botById, chooseBotMove, goFor } from "./chess/bots.mjs";
import { optionCommands } from "./chess/content.mjs";
import { classifyMove } from "./chess/classify.mjs";

const bot = botById("jarvis");
const options = optionCommands(bot ?? "jarvis");
const go = bot ? goFor(bot, "blitz") : "go movetime 450";
const choice = chooseBotMove(bot, fen, lines); // choice.move is legal or null
```

Pass the bot object into `optionCommands`. A bare string still selects the old classic / teacher / hunter / stone / spark personalities.

## Explicitly not done

- No Chess.com password, cookie, or script inside a live match.
- No real-time best-move help during an external competitive game.
- No copyrighted music and no GothamChess audio or video.
- Take Take Take was used only as a public reference for pace and weight. No assets or frame sequences were copied.
- Music bytes are not restored after a reload; the listener picks the files again.
- Celebrations are local overlays, not the shared particle engine.
