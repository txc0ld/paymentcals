"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { IncomeMix } from "@paymentcalcs/engine-relocation";
import { allowDraftRules } from "../draft-rules";
import type { JobKind, JobRequest, JobResponse, JobResults } from "./protocol";
import type { FormState } from "./state";

type Listener = (response: JobResponse) => void;

/** One worker for the page, shared by every section. */
export class RelocationClient {
  private worker: Worker | null = null;
  private nextId = 0;
  private workerFailed = false;
  private readonly listeners = new Map<number, Listener>();
  private readonly waiting = new Map<number, JobRequest>();
  private readonly latest = new Map<JobKind, number>();

  start(): void {
    if (this.worker || this.workerFailed || typeof Worker === "undefined") return;
    try {
      this.worker = new Worker(new URL("../../workers/relocation.worker.ts", import.meta.url));
      this.worker.onmessage = (event: MessageEvent<JobResponse>) => {
        this.waiting.delete(event.data.id);
        this.listeners.get(event.data.id)?.(event.data);
        this.listeners.delete(event.data.id);
      };
      this.worker.onerror = () => this.leaveWorker();
    } catch {
      this.worker = null;
    }
  }

  /** The worker did not load or crashed: finish its unanswered jobs on the page. */
  private leaveWorker(): void {
    this.worker?.terminate();
    this.worker = null;
    this.workerFailed = true;
    const unanswered = [...this.waiting.values()].filter((request) => this.listeners.has(request.id));
    this.waiting.clear();
    for (const request of unanswered) void this.runHere(request);
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.listeners.clear();
    this.waiting.clear();
  }

  run(job: Omit<JobRequest, "id" | "protocol" | "allowDraftRules">, listener: Listener): () => void {
    this.start();
    this.nextId += 1;
    const id = this.nextId;
    const request: JobRequest = { ...job, id, protocol: "pc-relocation-v1", allowDraftRules };
    this.latest.set(job.kind, id);
    this.listeners.set(id, listener);
    if (this.worker) {
      this.waiting.set(id, request);
      this.worker.postMessage(request);
    } else void this.runHere(request);
    return () => {
      this.listeners.delete(id);
      this.waiting.delete(id);
    };
  }

  /** Browsers without workers calculate on the page instead. */
  private async runHere(request: JobRequest): Promise<void> {
    const { InputInvalid, RulesUnavailable, isSuperseded, runJob } = await import("./compute");
    const { id, kind } = request;
    const reply = (response: JobResponse) => {
      this.listeners.get(id)?.(response);
      this.listeners.delete(id);
    };
    try {
      const result = await runJob(request, () => this.latest.get(kind) !== id);
      reply({ protocol: "pc-relocation-v1", id, kind, ok: true, result });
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
  }
}

export const RelocationClientContext = createContext<RelocationClient | null>(null);

export interface JobState<K extends JobKind> {
  /** The newest finished result; stays up, marked stale, while a new one runs. */
  result: JobResults[K] | null;
  running: boolean;
  failure: { reason: "rules" | "input" | "failed"; error: string } | null;
}

export function useRelocationJob<K extends JobKind>(
  kind: K,
  state: FormState,
  asOf: string | null,
  options: { enabled: boolean; mix?: IncomeMix; delay?: number },
): JobState<K> {
  const client = useContext(RelocationClientContext);
  const [job, setJob] = useState<JobState<K>>({ result: null, running: false, failure: null });
  const { enabled, delay = 150 } = options;
  const mix = options.mix ? JSON.stringify(options.mix) : "";
  const first = useRef(true);

  useEffect(() => {
    if (!enabled || !client || !asOf) return;
    setJob((previous) => ({ ...previous, running: true }));
    let cancel: (() => void) | undefined;
    const timer = setTimeout(
      () => {
        first.current = false;
        cancel = client.run(
          { kind, state, asOf, ...(mix ? { mix: JSON.parse(mix) as IncomeMix } : {}) },
          (response) => {
            if (response.ok) setJob({ result: response.result as JobResults[K], running: false, failure: null });
            // A failed run clears the old figures so they can't be misread.
            else setJob({ result: null, running: false, failure: { reason: response.reason, error: response.error } });
          },
        );
      },
      first.current ? 0 : delay,
    );
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [client, kind, state, asOf, enabled, mix, delay]);

  return job;
}
