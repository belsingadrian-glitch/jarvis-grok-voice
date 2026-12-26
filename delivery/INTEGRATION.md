# Grok TTS — integration notes

Milestone only: Grok is the shared online voice. The chat brains, microphone, speech recognition and updater are unchanged.

## Official API (checked 2026-12-26)

Guide: https://docs.x.ai/developers/model-capabilities/audio/text-to-speech

- `POST https://api.grok.com/v1/tts` — one utterance, raw audio. `Authorization: Bearer`. `language` is required.
- `wss://api.grok.com/v1/tts` — `text.delta` / `text.done` in, `audio.delta` / `audio.done` out. PCM is signed 16-bit little-endian mono.
- `GET https://api.grok.com/v1/api-key` — key check, no speech.
- 60,000 characters per request. Default voice `eve`. JARVIS look default is `leo`.
- Swedish is not in the documented language list. Unknown codes, including `sv`, are sent as `auto`.

`api.x.ai` answers the same routes. The module uses the documented host, `api.grok.com`.

## Files

Drop these into the JARVIS tree. Do not apply anything under the updater.

- `showcase/tauri/sidecar/groktts.mjs` — voice client. No chat call. No secret store of its own.
- `showcase/tauri/sidecar/test/groktts.test.mjs`
- `showcase/tauri/sidecar/speaker.mjs` — provider `grok`, `setLanguage`.
- `showcase/tauri/sidecar/sidekick.mjs` — secret name `grok-tts`, panel and guide wiring.
- `showcase/tauri/sidecar/about.mjs` and `test/about.test.mjs`
- `showcase/panel/panel.js` — Speaking page: Grok, voice list, key field.
- `showcase/onboarding/onboarding.js` — guide card, message `ob_grokkey`.

## How it stays separate

The mouth is `GrokVoice` in `groktts.mjs`. The brains stay in their own modules. A reply from Grok, Gemini or Claude is still text until `speaker.start()` sends it here.

The key is `grok-tts` in the existing secret store (`secrets.mjs`: Keychain, DPAPI or the desktop keyring). It is not read from the chat brain's xAI credential. Removing one does not remove the other. The same console key can be pasted into both places.

Offline, and whenever the voice fails before audio, the reply stays text. There is one Grok model, so a failure is not retried on another voice. Ollama is not spoken by this milestone.

## Turn it on

Speaking page → Voice provider → Grok, then add the key from https://console.x.ai/ . Or send `tts:grok` / `panel_grokkey` as the other voices already do.

Saved configs keep their current `tts`. New wording in the manual calls Grok the shared online voice. Set `config.tts` to `grok` when that should be the default for a new install.

## Tests

From `showcase/tauri/sidecar`:

```
node test/groktts.test.mjs
node test/about.test.mjs
node test/speaker.test.mjs
```

`speaker.test.mjs` still expects the shipped Fish beat clips. Those clips were not part of this change.
