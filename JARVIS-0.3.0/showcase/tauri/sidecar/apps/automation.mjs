import { dryRoutine, executeRoutine, gamingWorkspaceTemplate, studySessionTemplate, summarizeNotesTemplate } from "../../../modules/automation/routine.mjs";

const TEMPLATES = { study: studySessionTemplate, gaming: gamingWorkspaceTemplate, notes: summarizeNotesTemplate };

export async function handle(args = {}, host = {}) {
  if (host.signal?.aborted) return { ok: false, reason: "cancelled", externalActions: 0 };
  const routine = args.routine ?? (TEMPLATES[args.template] ?? studySessionTemplate)();
  if (args.op === "dry") {
    const run = await dryRoutine(routine, args.input ?? {});
    return { ok: run.ok, run, externalActions: 0 };
  }
  const consent = (action) => host.permissions?.has?.(action) === true;
  const run = await executeRoutine(routine, args.input ?? {}, {
    signal: host.signal,
    execute: host.execute,
    consent,
  });
  return { ok: run.ok === true, reason: run.reason ?? null, run, externalActions: run.externalActions ?? 0 };
}
