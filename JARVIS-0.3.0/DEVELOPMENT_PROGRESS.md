# JARVIS development progress

## Inherited workspace

The local 0.3.0 work extends 83315c7 with signed updater recovery, history, a personal release channel, Workbench, desktop controls and three-brain routing. Keep this tree as the baseline. Earlier Windows installer and local test-signing runs predate the HUD work and do not verify production releases.

## Completed milestone — compact Home navigation

Saved the pre-HUD tree as b001a9c. Home now offers Compact HUD and Expand panel. Opening another page restores the sidebar. The choice is transient. Existing Home actions and header remain available.

- `showcase/panel/panel.js` displays model, configured microphone, voice readiness, talk shortcut and Workbench task counts from panel state. It skips the recent-list refresh in compact mode.
- `showcase/panel/panel.css` collapses the sidebar and wraps labels using existing theme styles.
- `showcase/tauri/sidecar/test/workbench-panel.test.mjs` covers entry, exit, state changes, unavailable input, Stop and four navigation destinations.
- `DEVELOPMENT_PROGRESS.md` tracks scope and handoff.

Passed Node syntax check on panel.js and direct Node runs of workbench-panel, panelpages, updates-panel and brainsetup-panel (.test.mjs). These are DOM and regression checks. No native Windows visual test, audio capture, full build or production signing test in this milestone.

## Native Windows HUD sizing and transitions

Implemented on top of b2b1a34. Compact Home now requests 440 × 432 logical pixels. Expanded mode retains 560 × 560. Both dimensions are limited to the monitor work area. The panel reuses the tray anchor on transitions and refreshes it at open. Missing tray coordinates fall back to the lower right on Windows unless the work area is inset at the top.

Changed files

- `showcase/panel/panel.js` requests native size changes and restores focus inside the visible pane. If Stop disappears, focus returns to the HUD toggle.
- `showcase/tauri/src-tauri/src/main.rs` handles panel-only resizing, anchor reuse and placement errors.
- `showcase/tauri/src-tauri/src/panel_layout.rs` calculates physical bounds and tests top and bottom anchors, missing tray coordinates, negative monitor origins and constrained work areas.
- `showcase/tauri/src-tauri/src/panel_windows_test.rs` and `showcase/tauri/tests/panel-windows.js` exercise the Windows Tauri window, tray icon and WebView2 with preview state, without starting the sidecar.
- `DEVELOPMENT_PROGRESS.md` records measurements and verification limits.

| Scale | Expanded pixels | Compact pixels | Bottom edge, both modes | Method |
| --- | --- | --- | --- | --- |
| 100% | 560 × 560 | 440 × 432 | 1072 | Native Windows, 96 DPI |
| 125% | 700 × 700 | 550 × 540 | 1070 | Physical sizing plus WebView2 zoom |
| 150% | 840 × 840 | 660 × 648 | 1068 | Physical sizing plus WebView2 zoom |

Both attached monitors reported 96 DPI. The test used the real Windows tray icon on the 1920 × 1080 screen. No display settings changed. The test checked window bounds, restored position, header and Home overflow, native and DOM focus, rapid navigation, Stop disappearing and a dispatched Home key event. The system-wide 120/144 DPI and live mixed-DPI monitor changes remain unverified.

Targeted tests passed

- From `showcase/tauri/src-tauri`, after staging current panel assets in `../dist/panel`, run `cargo test --locked panel_ -- --include-ignored --nocapture`. Both tests passed. The Windows test is opt-in because it opens a foreground window and tray icon. It requires an unlocked desktop.
- Node syntax check on panel.js and four sidecar tests passed (workbench-panel, panelpages, updates-panel and brainsetup-panel). No full build or installer run.

## Claude voice repairs integrated after 804d7fd

Applied files.zip patches 1–5 in order (model, mic, recognition, Open Mic, mute). Resolved one startup context conflict by placing partial-download recovery after the existing voiceConfig() call. Preserved local provider, updater and native HUD code.

- `showcase/tauri/sidecar/sidekick.mjs` resumes incomplete downloads, requests a one-time model recheck after recognition failure, refreshes the mic list, restores wake hold and clears stale busy state when disabled.
- `showcase/tauri/sidecar/voicemodel.mjs` handles interrupted transfers and revalidation.
- `showcase/tauri/src-tauri/voice-win/src/main.rs` reports engine failures, releases input, resets mic retry delays on selection and avoids a duplicate failed open.
- `showcase/tauri/sidecar/test/voicemodel.test.mjs` and `test/voicerepair.test.mjs` cover recovery and helper configuration. Added a restart check for the saved microphone choice.

Passed 35 voice-win unit tests, 3 release-mode wake_e2e tests and 8 Node suites (voicerepair, voicemodel, speech, voicemode, voiceout, voicestudio, wakename, workbench-panel). Real Parakeet initialized and transcribed English and Swedish synthetic speech from WAV fixtures. Unrelated speech did not trigger a wake.

The Windows helper detected and selected both hardware inputs. Each produced level events with peak 0.00 and stopped reporting after cancel. The first probe checked wake too early during the two-second post-cancel cooldown. Retesting after cooldown confirmed wake listening, pause and resume on both devices. No microphone audio was saved. Live speech recognition remains unverified. Mute checks cover capture cancellation, wake hold and Voice off. The system-output mute option is Mac-only. No live mid-reply helper restart or full app build was tested.

## Windows Push to Talk and Tap & Talk after 80041bf

Select **Listening → Talking → Push / Tap** with Voice control enabled. Existing users retain Classic or Open Mic. Hold Ctrl+Shift+F8 for Push to Talk. Press Ctrl+Shift+F9 once to open the mic and again to mute. Change either key under Shortcuts. The existing 60-second session cap applies. Open Mic remains a separate wake-word mode. Manual mode blocks automatic and wake-triggered capture.

- `showcase/panel/panel.js` adds mode selection, key editing and compact HUD status from actual helper capture transitions.
- `showcase/tauri/sidecar/sidekick.mjs` persists settings, handles conflicts and suspends the voice shortcuts during key recording.
- `showcase/tauri/src-tauri/src/main.rs` and `src/voice.rs` register the Windows accelerators, filter repeated events and route capture status.
- `showcase/tauri/src-tauri/voice-win/src/main.rs` handles manual capture, release, cancellation, mode changes and invalidation of pending reads. Muting drops the input stream, clears samples and commits only previously recognized text. No raw microphone audio is forwarded by this path. An in-flight synchronous Parakeet call can finish locally but its result is discarded. No closing read runs, so early release can truncate speech.
- Regression files under `showcase/tauri` are `sidecar/test/voicerepair.test.mjs`, `sidecar/test/workbench-panel.test.mjs`, `src-tauri/src/voice/talk_windows.rs` and `tests/panel-windows.js`.

Passed 37 helper unit tests, 3 release wake tests, 9 Node suites (voicerepair, workbench-panel, panelpages, voicemodel, voicemode, speech, wakename, voiceout, voicestudio) and 2 interactive Windows tests. The global shortcut test used Windows-injected Ctrl+F23/F24 with real registrations, duplicate key-down events, a conflicting assignment and an isolated helper with WAV input. The WebView2 test used fixture status at 100% native and 125/150% emulated scaling. No installer build.

Separate Parakeet WAV checks returned a transcript in both modes and no further events after mute. One early stop dropped the last words. A physical mic produced 18 level events per mode, none after mute, with a peak of 0.00. Audible live speech and physical keyboard gestures remain unverified. No AI provider, TTS or updater changes.

## Grok streaming speech after f75be2a

Integrated the TTS portions of the supplied Grok Builder archive. No standalone web app, extra key storage or provider changes. Both online brains use the existing xAI credential. Speaking offers 28 voices with Eve retained as the default. Ollama stays text-only.

- `showcase/tauri/sidecar/groktts.mjs`, `speaker.mjs`, `sidekick.mjs`, `package.json` and `package-lock.json` adapt the voice list, cues, streaming and cancellation. The existing locked ws version is now a direct dependency. The existing REST path handles select rejected upgrades before text is sent.
- `showcase/panel/panel.js` saves voice selection. `showcase/jarvis/host.js`, `voice-out.js` and `showcase/onboarding/onboarding.js` limit playback to the intended window, disconnect cancelled sources and report playback completion before wake listening resumes.
- Sidecar regressions in `test/groktts.test.mjs`, `test/voiceout.test.mjs` and `test/workbench-panel.test.mjs` cover streaming, malformed audio, timeout, interruption, fallback, playback cleanup and voice selection.

Verified against the [official TTS guide](https://docs.grok.com/developers/model-capabilities/audio/text-to-speech). The authenticated voice list returned HTTP 200 and all 28 IDs. A live WebSocket synthesis of “Test.” with Eve, auto language and 24 kHz mono PCM returned 45,600 bytes in three audio frames. No user conversation was sent. The test did not play audio through physical speakers.

Passed 16 targeted Node suites, 37 voice-win tests, JS syntax checks and an in-memory sidecar bundle check. An isolated routing exercise with simulated cloud services verified shared xAI credentials for Gemini and Grok, wake hold and voice selection. A simulated outage switched to real local Ollama without a TTS call, then restored Grok. Physical speaker-to-mic feedback and live interruption during a full desktop session remain unverified. No full app build.

## 0.3.0 Windows preview — voice stabilization

The earlier manual-mode limitation is superseded. On release or second tap the helper detaches the existing capture buffer and stops the input stream. It discards stale partials and decodes the frozen samples locally with 250 ms of synthetic silence. No microphone tail is recorded. Cancellation, switching modes and a new take invalidate pending recognition.

- `showcase/tauri/src-tauri/voice-win/src/main.rs` contains the fix and tests for late callbacks, cancellation and superseded takes.
- `showcase/tauri/src-tauri/voice-win/tests/wake_e2e.rs` verifies mute before final recognition for both manual modes.
- `showcase/panel/panel.js` updates the manual mode hint. `showcase/tauri/src-tauri/src/voice/talk_windows.rs` and `showcase/tauri/tests/speaker-windows.js` exercise WebView2 playback, interruption and replacement.
- `PREVIEW_CHECKLIST.md` covers installation, audio, interruption and offline checks.

Passed 39 Rust helper tests, 4 real Parakeet WAV tests, 2 interactive Windows tests (hotkeys and playback), 5 Rust update/recovery tests and 19 Node suites. A separate command named a nonexistent updater.test.mjs. All three available Node update suites passed (update-channel, updates-panel and updatehistory).

Both manual modes returned “Hey Jarvis! What time is it?” including the last words. English and Swedish wake tests and unrelated speech rejection passed. A separate helper probe suspended wake detection during a recorded phrase and resumed it afterward. The WebView2 audio graph registered a nonzero signal, immediate stop and replacement completion. Both physical inputs emitted level events and stopped after mute, but peaked at 0.00. Audible live speech, actual speaker audibility and acoustic echo remain unverified.

Built Windows x64 NSIS with TAURI_BUNDLES=nsis and build.sh. The app version is 0.3.0. The unsigned preview has no signed feed configured. Existing updater, data and credential code were preserved. No installation over the existing app, installed-app startup, in-place migration, production update or remote publication was performed. Source delivery uses the committed tree only.

## Remaining work

Verify OS-level scaling on a 120/144 DPI desktop when available. Workbench counts reflect its queue only.

Retest speech with an audible hardware input. Review further Claude and Grok Builder patches separately.


## Modules — chess, study, business, vibe, studio

Added under `showcase/modules` without rebuilding the app and without editing credentials, the updater, speaking, or listening.

- Chess uses chess.js 1.4.0 for rules, castling, en passant, promotion and PGN. Stockfish 19 Lite WASM is vendored (GPL-3.0, see `chess/vendor/COPYING.txt`). Personalities, clocks, voice-move parsing, puzzles, openings, Elo stats and a MultiPV pick (Hunter captures, Stone stays quiet) are pure modules. `chess/engine.mjs` is the only file that starts the engine. The Node loader uses the `.cjs` copy because the package is ESM.
- Study covers an EN/SV quiz, SM-2 style cards, linear equations, Ohm's law, a projectile model and a local document read.
- Business covers margin, break-even, Swedish-default VAT, supplier scores, a plan, a storefront draft, marketing copy and a sandbox order. `settle: "live"` is refused unless both a person and a guardian allow it. No payment provider is called.
- Vibe stores a personality, compiles instructions, and parses media and RGB phrases into payloads. Nothing opens a socket.
- Studio writes a markdown note, slides, a local SVG poster, a short EN/SV dictionary, a project scaffold and task JSON.
- `gateway.mjs` `handleModule` is the sidecar entry. `showcase/panel/modules.js` is the pane hook. Wiring steps are in `showcase/modules/INTEGRATION.md`.

Tests: `cd showcase/modules && node --test test/modules.test.mjs test/engine.test.mjs`. The engine test asks the real Lite binary for a legal reply to 1.e4. Not verified here: a Windows HUD, the installer, a signed update, a live charge, a physical RGB device, or a media player.

## Modules — 0.4.0 expansion

Extended `showcase/modules` again. The 0.3.0 app, voice route, credentials and updater were not modified.

- Chess gained an opening explorer, centipawn reviews in English and Swedish, Stockfish line description, tactic sessions, voice commands such as "nytt parti" and "analysera", Ember and Snow boards, and a second piece drawing.
- Study gained stepped lessons, a pendulum, wave speed, a small element table, a chemical balancer, adaptive quizzes, exams, cloze items and session scores.
- Studio gained templates, HTML and text export, a real spreadsheet evaluator, file grouping, transcript organization and an image hook that stays refused until the host injects `generateImage`.
- Vibe gained atmosphere presets, tone selection, sound recipes and WLED, Hue and OpenRGB payloads. Suggested particle count is data for the shell.
- Business gained a cash forecast, order analytics and scripted planner, researcher and marketer agents. They are marked simulated.
- Mission Control, Knowledge Lab and Automation Studio are new folders. Automation will not run pay, publish, credential, shell, network or device steps without `auth.approve`, and it still sends nothing.
- `contracts/ui.mjs`, `UI_CONTRACT.md` and `FEATURES.md` are the shell contract and the completion report. `INTEGRATION.md` lists the new ops.

Tests: `cd showcase/modules && node --test test/*.test.mjs`. Fifteen tests passed in this session, including the real Stockfish reply to 1.e4. Not verified: a Windows HUD, the installer, a signed update, a live charge, a physical RGB device, a media player, or an image provider.

## Modules — 0.5.0 feature pass

The named 0.4.0 source zip was not in this workspace. New files were added beside the donor modules. Voice, credentials, the updater and the panel shell were not edited. Details are in `GROK_HANDOFF.md`.

Mission projects persist, reject cycles, and refuse to mark an agent as run without a job id. Knowledge search returns a passage or says evidence is missing. Automation dry-runs report zero external actions, and the sidecar ignores a page approval flag. Study hides the answer to `7 − 3x = 19` until submit. Studio writes real DOCX, PPTX, XLSX and PDF containers. Business checkout stays disabled.

`node --test test/apps05.test.mjs test/expand.test.mjs test/modules.test.mjs` passed 24 tests after the sidecar case. The Stockfish engine test was not re-run. No Windows install, lamp, or live model call was made.

