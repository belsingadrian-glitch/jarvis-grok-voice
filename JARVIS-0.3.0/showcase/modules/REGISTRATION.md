# Optional registration patch

Claude owns the shell registry. Do not apply this until the page kit in the 0.4.0 tree matches `showcase/apps/kit.js` (`mount`, `leave`, `command`). These ids are new surfaces. They do not replace chess, study, studio, vibe, or business.

| id | page | sidecar | title.en | title.sv |
| --- | --- | --- | --- | --- |
| mission | `showcase/apps/mission.js` | `showcase/tauri/sidecar/apps/mission.mjs` | Mission | Uppdrag |
| knowledge | `showcase/apps/knowledge.js` | `showcase/tauri/sidecar/apps/knowledge.mjs` | Knowledge | Kunskap |
| automation | `showcase/apps/automation.js` | `showcase/tauri/sidecar/apps/automation.mjs` | Automation | Automatisering |

Each sidecar export is `handle(args, host)`. Pass the real permission set on `host.permissions`. Do not forward `args.approve`.

Leave handlers must drop key listeners. Mission and knowledge persist through `host.storage`, not a second database.

Commands already parsed inside the pages:

| Phrase | Result |
| --- | --- |
| `new project Fysikprov` / `nytt projekt Fysikprov` | create project |
| `add task Läs` / `lägg till Läs` | add task |
| `search förändring` / `sök förändring` | search notes |
| `dry run` / `torrkör` | dry run |
| `stop` / `stoppa` | cancel |

No panel.js edit is included in this pass.
