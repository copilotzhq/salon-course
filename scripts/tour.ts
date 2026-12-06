import { existsSync } from "node:fs";
import process from "node:process";
import { createRuntime } from "pairz";
import type { Message } from "pairz/plugins/agents";
import { memoryStore } from "pairz/stores/memory";
import { openDesk, plugins } from "../app.ts";
import { bookedBy, customer, LINKS, sam, seen } from "../tests/kit.ts";
import { assistant } from "../tests/ways.ts";

if (existsSync(".env")) process.loadEnvFile();

// The salon in memory, with the model .env says: OpenAI with a key, Pairz's offline one without.
const store = memoryStore();
const runtime = await createRuntime({
  store,
  plugins: plugins({ links: LINKS, openai: process.env.OPENAI_API_KEY }),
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

console.log(`\nThe desk sees:\n${await seen(runtime, "bookings", sam)}`);
console.log("\nThe record:");
for (const [slot, by] of Object.entries(await bookedBy(store))) console.log(`  ${slot}  ${by}`);
await runtime.close();
