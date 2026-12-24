import { InputInvalid, RulesUnavailable, isSuperseded, runJob } from "../lib/relocation/compute";
import type { JobKind, JobRequest, JobResponse } from "../lib/relocation/protocol";

/** Newest request of each kind wins; older ones stop at their next pause. */
const latest = new Map<JobKind, number>();

self.onmessage = async (event: MessageEvent<JobRequest>) => {
  const request = event.data;
  if (request.protocol !== "pc-relocation-v1") return;
  const { id, kind } = request;
  latest.set(kind, id);
  const reply = (response: JobResponse) => self.postMessage(response);
  try {
    const result = await runJob(request, () => latest.get(kind) !== id);
    if (latest.get(kind) === id) reply({ protocol: "pc-relocation-v1", id, kind, ok: true, result });
  } catch (error) {
    if (isSuperseded(error)) return;
    reply({
      protocol: "pc-relocation-v1",
      id,
      kind,
      ok: false,
      reason: error instanceof RulesUnavailable ? "rules" : error instanceof InputInvalid ? "input" : "failed",
      error: error instanceof Error ? error.message : "calculation failed",
    });
  }
};
