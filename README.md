# JARVIS Grok voice and modules

Grok text-to-speech is the shared online voice. Grok, Gemini, and Ollama still only write the reply. The microphone, speech recognition, credentials, and updater are not changed by this tree.

## Voice

- `src/lib/jarvis/groktts.mjs` — voice client for `POST` and `wss://api.grok.com/v1/tts`. The chat brain is not called. The credential name is `grok-tts`, separate from the chat key.
- `src/lib/jarvis/speak.ts` — preview speak action. If the key is missing, or the brain is Ollama, the line stays text.
- `delivery/INTEGRATION.md` — how to drop the client into the desktop sidecar.

Swedish is sent as `auto`. The default JARVIS voice is `leo`.

## Modules (JARVIS 0.3.0)

Drop-in source for Codex. It does not rebuild the desktop app.

- `JARVIS-0.3.0/showcase/modules/` — chess, study, business, vibe, studio, and the later rooms. `gateway.mjs` is the single `handleModule` entry. The 0.5.0 pass adds Mission, Knowledge, and Automation workflows. See `JARVIS-0.3.0/GROK_HANDOFF.md`.
- `JARVIS-0.3.0/showcase/modules/INTEGRATION.md` — how to mount one Modules pane without touching speaking, listening, secrets, or the updater.
- `JARVIS-0.3.0/showcase/panel/modules.js` — the pane hook.
- `JARVIS-0.3.0/DEVELOPMENT_PROGRESS.md` — what was verified and what was not.
- `src/components/jarvis/Desk.tsx` — playable preview of the same modules. Stockfish runs in the browser from `public/stockfish/`.

Chess uses chess.js (BSD-2-Clause) and Stockfish 19 Lite (GPL-3.0). The engine, its JavaScript, and `COPYING.txt` are in `showcase/modules/chess/vendor/`. Original piece art is geometric, not a Staunton set.

```bash
cd JARVIS-0.3.0/showcase/modules
npm install
npm test
```

## Zip download

https://github.com/belsingadrian-glitch/jarvis-grok-voice/archive/refs/heads/main.zip
