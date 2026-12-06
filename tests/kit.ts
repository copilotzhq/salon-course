import { type Actor, createRuntime, type Runtime } from "pairz";
import { withLatency } from "pairz/stores/latency";
import { memoryStore } from "pairz/stores/memory";
import { plugins } from "../app.ts";

/** Sam works at the salon: a person. */
export const sam: Actor = { kind: "person", id: "sam" };

/**
 * The app, in memory, as app.ts makes it. `executors` and `latency` run it as a server does:
 * several calls at once, each read a few milliseconds away.
 */
export async function start(options: { executors?: number; latency?: number } = {}) {
  const memory = memoryStore();
  const store = options.latency ? withLatency(memory, options.latency) : memory;
  const runtime = await createRuntime({
    store,
    plugins: plugins(),
    ...(options.executors ? { executors: options.executors } : {}),
  });
  return { runtime, store };
}

/** A text View's output, as `actor` sees it now. */
export async function seen(runtime: Runtime, view: string, actor: Actor): Promise<string> {
  const observed = runtime.observe<string>(view, {}, { actor });
  try {
    const output = await observed.ready;
    if (output.status !== "ready") throw new Error(`${view}: ${JSON.stringify(output)}`);
    return output.value;
  } finally {
    observed.close();
  }
}
