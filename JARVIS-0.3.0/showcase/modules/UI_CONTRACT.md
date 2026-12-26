# UI contract — 0.4.0

Claude's shell can subscribe to plain objects. The modules do not draw the particle field.

```js
import { uiEvent, UI_EVENTS, UI_VERSION } from "./contracts/ui.mjs";

const event = uiEvent("vibe", "vibe.atmosphere", {
  atmosphere: "focus",
  particles: { suggestedCount: 25000, palette: ["#101614", "#c6a15b"], motion: "still", density: 0.35 },
});
```

`UI_VERSION` is `"0.4.0"`. `UI_EVENTS` lists the names. Each event is `{ version, module, name, data, particles, atmosphere }`. `particles` and `atmosphere` are null when the module has nothing to say about the shell.

| name | when |
| --- | --- |
| `chess.move` | a legal move was accepted |
| `chess.eval` | Stockfish returned a centipawn or mate |
| `chess.review` | a line or a mistake note is ready |
| `study.step` | a lesson or exam step changed |
| `study.diagram` | `diagram(kind)` returned labeled parts |
| `business.series` | a simulated cash series is ready |
| `vibe.atmosphere` | palette, motion, density, suggested count |
| `studio.export` | a local file body is ready |
| `mission.board` | tasks, columns, progress |
| `knowledge.map` | concept nodes and edges |
| `automation.step` | a dry-run step finished or stopped |

Particle fields the shell may read:

- `suggestedCount` — hint, including 25000. The module does not create that many objects.
- `palette` — hex colors already used by the desk.
- `motion` — `still`, `drift`, or `pulse`.
- `density` — 0 to 1.

Device and player fields stay `transport: "payload-only"`. The shell must not treat them as permission to open a socket.
