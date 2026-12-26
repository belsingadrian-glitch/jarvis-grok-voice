# JARVIS 0.4.0 feature report

Baseline is the 0.3.0 tree. These modules were added beside it. Voice routing, credentials, the updater and the panel shell were not edited. Nothing was published.

| Request | State | Where |
| --- | --- | --- |
| Stockfish, difficulty, personalities | Done, from 0.3.0 | `chess/engine.mjs`, `content.mjs` |
| Opening explorer | Done | `chess/explore.mjs` |
| Position analysis and eval graph data | Done | `describeAnalysis`, `reviewGame` |
| Mistake explanations | Done, from centipawn loss, EN/SV | `explainMove` |
| Tactical puzzles and training | Done | puzzles in `content.mjs`, `startTactics` |
| PGN, match history, voice commands | Done | existing PGN plus `parseChessCommand` |
| Custom boards and pieces | Done | Ember and Snow themes, solid and ring geometry |
| Offline chess | Done | no network in the chess path |
| Tutoring, EN/SV, math steps | Done | `study/tutor.mjs` |
| Physics simulations | Done | projectile, pendulum, wave |
| Chemistry | Done | local element table and equation balancer |
| Biology | Done | lesson plus quiz items, cell diagram data |
| Flashcards, adaptive quiz, exams | Done | existing SM-2, `startAdaptive`, `startExam` |
| Document study and cloze | Done | `readDocument`, `clozeFromDocument` |
| Study sessions and progress | Done | `openStudySession`, `progressReport` |
| Documents, slides, SVG | Done | existing studio plus HTML/text export |
| Spreadsheets | Done | `SUM` and `A1+B1` in `studio/make.mjs` |
| Project templates, files, history | Done | `fromTemplate`, `organizeFiles`, `rememberProject` |
| Image generation | Host only | `requestImage` refuses unless `deps.generateImage` exists |
| Audio transcription | Partial | organizes a transcript; does not open the microphone |
| Translation | Done | existing dictionary |
| Personality, styles, tone | Done | profiles plus `toneFor` and `STYLES` |
| Media controls | Done, payload only | `parseMedia` |
| RGB adapters | Done, payload only | WLED, Hue, OpenRGB objects. No socket |
| Atmosphere, sound recipes, focus/relax | Done | `vibe/atmosphere.mjs` |
| Particle UI | Contract only | `contracts/ui.mjs`. Count is a hint, not 25000 drawn sprites |
| Business planning and research | Done, simulated | `runAgent`, existing plan and brief |
| Supplier comparison, inventory, orders | Done, sandbox | existing business module |
| Financial simulation and analytics | Done | `projectCash`, `analytics` |
| Storefront and marketing drafts | Done | existing |
| Live payments | Refused | still blocked without a person and a guardian, and never sent |
| Mission board, milestones, dependencies | Done | `mission/mission.mjs` rejects cycles |
| Agent task status | Done as data | `setAgent`. No process is launched |
| Knowledge index, notebooks, concept map | Done | `knowledge/knowledge.mjs` |
| Automation editor data, dry run, cancel | Done | `automation/automation.mjs` |
| Sensitive approval | Done | pay, publish, credential, shell, network, device |
| New AI brains | Not added | Grok, Gemini, Ollama remain the only brains |

Not verified: Windows HUD, installer, signed update, a physical lamp, a media player, a live payment, or a host image provider.
