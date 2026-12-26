# JARVIS Grok voice

Grok text-to-speech is the shared online voice. Grok, Gemini, and Ollama still only write the reply. The microphone, speech recognition, and updater are not part of this tree.

## What is here

- `src/lib/jarvis/groktts.mjs` — voice client for `POST` and `wss://api.grok.com/v1/tts`. The chat brain is not called. The credential name is `grok-tts`, separate from the chat key.
- `src/lib/jarvis/speak.ts` — preview speak action. If the key is missing, or the brain is Ollama, the line stays text.
- `src/routes/index.tsx` — voice desk.
- `delivery/INTEGRATION.md` — how to drop the client into the desktop sidecar.

Swedish is sent as `auto`. The default JARVIS voice is `leo`.

## Zip download

https://github.com/belsingadrian-glitch/jarvis-grok-voice/archive/refs/heads/main.zip
