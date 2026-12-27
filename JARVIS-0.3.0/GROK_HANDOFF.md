# GROK_HANDOFF — 0.5.0 feature pass

Starting point: the donor modules already in this tree (`JARVIS-0.3.0/showcase/modules`). The brief named `JARVIS-0.4.0-source.zip` inside `JARVIS-0.4.0-delivery.zip` (inner SHA-256 `2a4a37b1e793627bd3dcd57b898750b48c7146c7f15085ce7690ff7cb4323907`). That archive was not in the workspace, so nothing was unpacked over an older snapshot and no 0.4.0 file was overwritten. Voice routing, credentials, the updater, and the panel shell were not edited. Nothing was pushed.

## Where the code is

| Surface | Path |
| --- | --- |
| Mission logic | `showcase/modules/mission/flow.mjs` |
| Knowledge logic | `showcase/modules/knowledge/notebook.mjs` |
| Automation logic | `showcase/modules/automation/routine.mjs` |
| Chess analysis view | `showcase/modules/chess/safety.mjs` |
| Study guide | `showcase/modules/study/guide.mjs` |
| Office packs | `showcase/modules/studio/pack.mjs` |
| Device honesty | `showcase/modules/vibe/devices.mjs` |
| Business scenario | `showcase/modules/business/scenario.mjs` |
| Cross-module path | `showcase/modules/cross/path.mjs` |
| Pages | `showcase/apps/{mission,knowledge,automation}.js` plus `kit.js` |
| Sidecar | `showcase/tauri/sidecar/apps/{mission,knowledge,automation}.mjs` |
| Optional wiring | `showcase/modules/REGISTRATION.md` |
| Tests | `showcase/modules/test/apps05.test.mjs` |

Existing 0.4 exports in `mission.mjs`, `knowledge.mjs`, `automation.mjs`, chess, study, studio, vibe and business were left in place. `gateway.mjs` gained ops and still does not import the speaker, secrets, or the updater.

## What Claude must bind

Sidecar signature is `handle(args, host)`. `host.signal` aborts the call. `host.storage.get/set` is the profile. `host.execute(action, params, { signal })` is the single executor. `host.permissions.has(action)` is the only consent check. A boolean on `args` is ignored.

| Module | Needs from Claude |
| --- | --- |
| mission | Storage, and a Workshop job id before any task is marked running. `bindWorkshop` refuses a missing id and does not set `agentRan`. |
| knowledge | Approved file reads only. Pass `host.mode = "cloud"` only when a cloud call will actually happen. There is no crawler. |
| automation | One executor. Imported Watch & Learn routines stay `draft: true` and `enabled: false`. Dry runs never call `execute`. |
| vibe | `host.settings.set` for profiles. `host.device` plus `host.consent === true` before WLED or Hue. OpenRGB only when `device.connected`. A payload is not a change. |
| studio | `deps.generateImage` and `provider.translate` only when those hosts exist. |
| chess | Dispose the Stockfish worker on leave. `acceptEngine` drops a reply whose FEN is no longer current. |

## Events

`UI_VERSION` stays `"0.4.0"`. Particle `suggestedCount` is still a hint. New data uses the same `uiEvent` names. A count does not draw sprites.

## Sample boundaries

Mission create:

```json
{ "op": "project", "name": "Fysikprov" }
```

Response includes `desk.projects[0].name`. A cycle returns `{ "ok": false, "reason": "cycle" }` and the previous desk.

Knowledge with no hit:

```json
{ "found": false, "answer": "No evidence in the selected notes.", "processing": "local" }
```

Automation when the executor is missing, even if the page sent `approve: true`:

```json
{ "ok": false, "reason": "executor-unavailable", "externalActions": 0 }
```

Cancelled work returns `reason: "cancelled"` and does not continue the walk.

## Tests actually run

`node --test` in `showcase/modules` for `apps05.test.mjs`, `expand.test.mjs`, and `modules.test.mjs`: 23 passed. The Stockfish engine test was not re-run in this pass. No Windows install, lamp, payment, or live model call was made.

## Not done

No registration was written into the shared shell. Chess graph restore is in `safety.mjs` and the preview buttons; the desktop page module for chess was not rebuilt. Audio and video files are not decoded. Full-sentence translation stays offline unless a provider function is injected. Business checkout cannot be enabled from the scenario object.
