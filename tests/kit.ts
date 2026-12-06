import { type Actor, createRuntime, type Plugin, type Runtime } from "pairz";
import { withLatency } from "pairz/stores/latency";
import { memoryStore } from "pairz/stores/memory";
import { DESK, openDesk, plugins } from "../app.ts";

/** Sam works at the salon: a person, at the desk (`in`), as a page of the desk says. */
export const sam: Actor = { kind: "person", id: "sam", in: DESK };

/**
 * The app, in memory, as app.ts makes it, and the desk Sam manages. `plugins` come after the
 * app's (a page's front ends, a test's own). `executors` and `latency` run it as a server does:
 * several calls at once, each read a few milliseconds away.
 */
export async function start(
  options: { plugins?: Plugin[]; executors?: number; latency?: number } = {},
) {
  const memory = memoryStore();
  const store = options.latency ? withLatency(memory, options.latency) : memory;
  const runtime = await createRuntime({
    store,
    plugins: [...plugins(), ...(options.plugins ?? [])],
    ...(options.executors ? { executors: options.executors } : {}),
  });
  await openDesk(runtime);
  return { runtime, store };
}

/** A customer: a contact, with a chat of their own at the desk and nothing else. */
export async function customer(runtime: Runtime, name: string) {
  const { contact } = await runtime.call<{ contact: string }>("contact.start", {
    in: DESK,
    via: "test",
    name,
  });
  const { thread } = await runtime.call<{ thread: string }>("contact.chat", { contact, in: DESK });
  return { actor: { kind: "contact", id: contact } as Actor, thread };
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
