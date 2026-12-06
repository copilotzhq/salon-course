import { customer, sam, seen, start } from "./tests/kit.ts";

// The salon in memory, and the desk Sam manages. Bia and Caio are customers: contacts.
const { runtime, store } = await start();
const bia = await customer(runtime, "Bia");
const caio = await customer(runtime, "Caio");

await runtime.call("booking.make", { slot: "tue-10", thread: bia.thread }, { actor: bia.actor });
await runtime.call("booking.make", { slot: "wed-15", thread: caio.thread }, { actor: caio.actor });
await runtime.call("booking.make", { slot: "thu-09", name: "Rui" }, { actor: sam });
await runtime
  .call("booking.cancel", { slot: "tue-10" }, { actor: caio.actor })
  .catch((error) => console.log(`Caio cancels Tue 10:00. Refused: ${error.message}\n`));

console.log(`Sam sees:\n${await seen(runtime, "bookings", sam)}\n`);
console.log(`Bia sees:\n${await seen(runtime, "bookings", bia.actor)}\n`);
console.log(`Caio sees:\n${await seen(runtime, "bookings", caio.actor)}\n`);
console.log(`Everyone sees:\n${await seen(runtime, "slots", caio.actor)}\n`);

console.log("The record of bookings:");
const names: Record<string, string> = { [bia.actor.id]: "Bia", [caio.actor.id]: "Caio" };
for (const { seq, type, actor, data } of await store.events(0)) {
  const action = String(data.action ?? "");
  if (!type.startsWith("booking.") && !action.startsWith("booking.")) continue;
  const what = (data.doc as { label?: string } | undefined)?.label ?? action;
  const who = `${actor?.kind} ${names[actor?.id ?? ""] ?? actor?.id}`;
  console.log(`#${seq} ${type.padEnd(17)} ${what.padEnd(15)} ${who}`);
}
await runtime.close();
