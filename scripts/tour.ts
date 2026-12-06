import { existsSync } from "node:fs";
import process from "node:process";
import { createRuntime } from "pairz";
import type { Message } from "pairz/plugins/agents";
import { memoryStore } from "pairz/stores/memory";
import { openDesk, plugins } from "../app.ts";
import { bookedBy, customer, LINKS, sam, seen } from "../tests/kit.ts";
import { visit } from "../front.ts";
import { assistant, graph, NUMBER, visitor, whatsapp } from "../tests/ways.ts";

if (existsSync(".env")) process.loadEnvFile();

// The salon in memory, with the model .env says: OpenAI with a key, Pairz's offline one without.
// Meta's Graph API is a fake; everything else (OpenAI) is the real one.
const meta = graph();
const store = memoryStore();
const runtime = await createRuntime({
  store,
  fetch: (input, init) =>
    String(input instanceof Request ? input.url : input).startsWith("https://graph.facebook.com/")
      ? meta.fetch(input, init)
      : fetch(input, init),
  plugins: plugins({ links: LINKS, openai: process.env.OPENAI_API_KEY, whatsapp: NUMBER }),
});
await openDesk(runtime);

/** What the concierge said last in a chat, as the desk reads it. */
const said = async (thread: string) =>
  (await runtime.query<Message[]>("message.history", { thread }, { actor: sam })).at(-1)?.text;

// The web page: Sam books a walk-in at the desk.
await runtime.call("booking.make", { slot: "tue-10", name: "Rui" }, { actor: sam });
console.log("desk      › booked Tue 10:00 for Rui");

// The salon's own agent, in Bia's chat.
const bia = await customer(runtime, "Bia");
const asked = "Hi! Can you list slots on Tuesday late morning, and book one for me?";
await runtime.call("chat.send", { thread: bia.thread, text: asked }, { actor: bia.actor });
await runtime.idle();
console.log(`bia       › ${await said(bia.thread)}`);

// An assistant over MCP: the first line of what its model reads back.
const booked = await assistant(runtime, "conversation-1").call("book", { slot: "wed-15" });
console.log(`assistant › ${booked.text?.split("\n")[0]}`);

// A visitor on the salon's site.
const site = await visitor(runtime, "198.51.100.7", visit);
const { thread } = await site.call<{ thread: string }>("chat.send", {
  text: "Hello! Please list slots on Friday afternoon, and book one.",
});
await runtime.idle();
console.log(`site      › ${await said(thread)}`);
await site.close();

// A customer on WhatsApp: what went back to her phone.
await whatsapp(runtime, { phone: "5511988887777", name: "Dora" }, "Saturday at 10, please.");
console.log(`whatsapp  › ${meta.texts("5511988887777").at(-1)}`);

console.log(`\nThe desk sees:\n${await seen(runtime, "bookings", sam)}`);
console.log("\nThe record:");
for (const [slot, by] of Object.entries(await bookedBy(store))) console.log(`  ${slot}  ${by}`);
await runtime.close();
