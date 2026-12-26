# Codex integration — JARVIS modules

Drop-in modules for the 0.3.0 tree. They do not import the speaker, the secret store, the microphone, or the updater. Do not edit those files to wire this in.

## Dependencies

- `chess.js@1.4.0` (BSD-2-Clause). Install it in `showcase/modules` (`npm install`). It is not vendored.
- Stockfish 19 Lite single-file WASM, already in `showcase/modules/chess/vendor/` (`stockfish-19-lite-single.cjs`, `.js`, `.wasm`) plus `COPYING.txt`. Stockfish is GPL-3.0. The sidecar is AGPL-3.0, so shipping the engine with it is the compatible path. The pieces are original geometry, not a Staunton set. Puzzle positions are original.
- Node tests: `cd showcase/modules && node --test test/*.test.mjs`.

## Sidecar

Route one message type. Keep the existing `bench` path.

```js
import { handleModule } from "../../modules/gateway.mjs";

if (message.type === "module") {
  const result = await handleModule(state.modules, message);
  state.modules = { ...state.modules, ...result };
  return result;
}
```

`handleModule(state, message)` reads `message.module` and `message.op`.

| module | op | fields |
| --- | --- | --- |
| chess | `new` | `control` bullet/blitz/rapid/unlimited, `personality` classic/teacher/hunter/stone/spark, `human` w/b, `theme` |
| chess | `move` | `move` SAN or `{ from, to, promotion }` |
| chess | `voice` | `text` from the existing transcript. This only parses. It does not open the mic. |
| chess | `engine` | none. Calls Stockfish on the sidecar and plays the move. |
| chess | `puzzle` / `opening` | `id` |
| chess | `pgn` | `pgn` |
| chess | `resign` / `tick` | `tick` takes `now` |
| study | `quiz` `grade` `solve` `read` `review` | `lang`, `id`+`choice`, `equation`, `text`, `id`+`grade` |
| business | `margin` `breakEven` `vat` `suppliers` `order` | order uses `message.order` and `message.auth` |
| vibe | `save` `media` `lights` | profile, or a command string |
| studio | `slides` `translate` | `outline`, `text`+`to` |

`order.settle === "live"` returns `{ ok:false, reason:"authorization" }` unless `auth.human` and `auth.guardian` are both true. Even then the module only updates the sandbox object. It never calls a payment provider.

`media` and `lights` return payloads with `transport: "payload-only"`. Do not open a socket to a player or a lamp from this module.

Chess engine entry is `askStockfish` in `chess/engine.mjs`. It loads the `.cjs` vendor file because the modules package is `"type":"module"`. The browser worker, if you add one, must use the `.js` file with the `.wasm` beside it (same basename). Pass a fake `deps.askStockfish` in tests so the WASM stays in `test/engine.test.mjs` only.

## Panel

`showcase/panel/modules.js` defines `window.jarvisModules`, same shape as Workbench. In `panel.js`, next to the workbench mount:

```js
const mods = window.jarvisModules?.({ el, btn, group, invoke, send, act, note, hide, state: () => state, render: () => render('modules') });
const modules = () => mods?.page() || [group('Modules', 'Waiting for JARVIS…')];
```

Add `modules` to `PANES`. In `showcase/panel/index.html` add a nav button (`data-page="modules"`) and `<section class="pane" id="pane-modules">`, and `<script src="modules.js"></script>` before `panel.js`.

Do not edit the speaking page, the listening page, or the updater page. Voice moves should be the transcript string you already have, sent as `{ type:'module', module:'chess', op:'voice', text }`.

## Brains

Grok, Gemini and Ollama stay the only chat brains. These modules answer without a model. A brain can explain a result later; it should not be required for a legal move, a quiz grade, or a margin.

## 0.4.0 modules

Same `handleModule` entry. New `message.module` values: `mission`, `knowledge`, `automation`. Existing modules gained ops and did not change the old ones.

| module | op | what it does |
| --- | --- | --- |
| chess | `command` | `text` may be "new game", "analysera", "puzzle", "italian", or a normal move |
| chess | `explore` | book match from `sans` or the current PGN |
| chess | `review` | `points` as `{ cp, san, color }[]` in white centipawns |
| chess | `analyze` | one Stockfish search, described in SAN |
| chess | `train` / `train-move` | tactic session |
| study | `lesson`, `balance`, `element`, `pendulum`, `wave`, `adapt`, `exam`, `diagram`, `cloze`, `session` | local tutoring |
| business | `forecast`, `analytics`, `agent` | simulated series and scripted agents |
| vibe | `atmosphere`, `rgb`, `tone` | particle hint plus WLED, Hue or OpenRGB payloads |
| studio | `template`, `export`, `sheet`, `transcript`, `image` | `image` returns `unsupported` unless `deps.generateImage` is injected |
| mission | `new`, `task`, `move`, `depend`, `export`, `import` | local board, cycle check |
| knowledge | `doc`, `search`, `relate`, `map` | local index |
| automation | `template`, `dry-run`, `cancel` | interpreter. `pay`, `publish`, `credential`, `shell`, `network`, `device` need `auth.approve` and still send nothing |

Brains stay Grok, Gemini and Ollama. Do not import them from these modules. If a later explanation needs a model, the sidecar may pass `deps.askBrain`. Image generation is host-injected only.

UI events for the particle shell are `uiEvent` in `contracts/ui.mjs`. See `UI_CONTRACT.md`. A feature-by-feature report is `FEATURES.md`.


## What this does not do

No Windows HUD screenshot, no installer, no signed update, no live card charge, no RGB device, no media app, no image-provider call. Creative images here are local SVG unless the host injects `generateImage`. Document text is counted locally, not sent to a vision model.

