import {
  type Actor,
  createRuntime,
  definePlugin,
  type Plugin,
  type Runtime,
  type Store,
} from "pairz";
import type { LlmAdapter, LlmRequest } from "pairz/plugins/models";
import { withLatency } from "pairz/stores/latency";
import { memoryStore } from "pairz/stores/memory";
import { DESK, openDesk, plugins, type Settings } from "../app.ts";

/** Where the app is (this machine, so dev sign-in is there), and its secret: 32 bytes or more. */
export const LINKS = {
  origin: "http://127.0.0.1:8080",
  secret: "a-secret-for-the-salon-tests-0123456789",
};

/** Sam works at the salon: a person, at the desk (`in`), as a page of the desk says. */
export const sam: Actor = { kind: "person", id: "sam", in: DESK };

export type Move = string | { tool: string; input?: Record<string, unknown> };

/** A model that plays its moves in order, one per call, and keeps what each call sent it. */
export function scripted(moves: Move[]) {
  const sent: LlmRequest[] = [];
  const adapter: LlmAdapter = {
    async *generate(request) {
      sent.push(request);
      const move = moves.shift();
      if (move === undefined) throw new Error(`The script has no move for call ${sent.length}.`);
      if (typeof move === "string") yield { type: "text", text: move };
      else {
        const call = { id: `call-${sent.length}`, name: move.tool, input: move.input ?? {} };
        yield { type: "tool_call", call };
      }
    },
  };
  return { adapter, sent };
}

/**
 * The app, in memory, as app.ts makes it, with the `concierge` alias on a script of `moves`, and
 * the desk Sam manages. `settings` patch the app's; `plugins` come after its own (a page's front
 * ends, a test's).
 * `executors` and `latency` run it as a server does: several calls at once, each read a few
 * milliseconds away.
 */
export async function start(
  options: {
    moves?: Move[];
    settings?: Partial<Settings>;
    plugins?: Plugin[];
    /** What plugin code calls outside services with (Meta's Graph API, in WhatsApp's tests). */
    fetch?: typeof fetch;
    executors?: number;
    latency?: number;
  } = {},
) {
  const memory = memoryStore();
  const store = options.latency ? withLatency(memory, options.latency) : memory;
  const concierge = scripted(options.moves ?? []);
  const script = definePlugin({
    name: "test-script",
    resources: {
      provider: { script: { adapter: "script" } },
      model: { concierge: "script/concierge" },
    },
    adapters: { llm: { script: concierge.adapter } },
  });
  const runtime = await createRuntime({
    store,
    plugins: [
      ...plugins({ links: LINKS, ...options.settings }),
      script,
      ...(options.plugins ?? []),
    ],
    ...(options.fetch ? { fetch: options.fetch } : {}),
    ...(options.executors ? { executors: options.executors } : {}),
  });
  await openDesk(runtime);
  return { runtime, store, concierge };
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

/** An actor as the record names it: "person sam", "agent concierge for contact c-…". */
export const who = (actor: Actor): string =>
  `${actor.kind} ${actor.id}${actor.for ? ` for ${who(actor.for as Actor)}` : ""}`;

/**
 * Who made each booking, by its slot's label, from the record (the store's events). A contact is
 * named by its name, or by the way it came in when it has none (`by mcp`).
 */
export async function bookedBy(store: Store): Promise<Record<string, string>> {
  const contacts = (await store.find("contact", {})) as {
    _id: string;
    name?: string;
    via: string;
  }[];
  const named = (actor: Actor): Actor => {
    const contact = actor.kind === "contact" ? contacts.find((c) => c._id === actor.id) : undefined;
    return {
      ...actor,
      ...(contact ? { id: contact.name ?? `by ${contact.via}` } : {}),
      ...(actor.for ? { for: named(actor.for as Actor) } : {}),
    };
  };
  const made: Record<string, string> = {};
  for (const event of await store.events(0)) {
    if (event.type !== "booking.created") continue;
    const { doc } = event.data as { doc: { label: string } };
    made[doc.label] = who(named(event.actor!));
  }
  return made;
}
