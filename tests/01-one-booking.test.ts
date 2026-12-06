import assert from "node:assert/strict";
import { test } from "node:test";
import { personOf } from "pairz";
import { sam, start } from "./kit.ts";

test("Sam books a slot once, and the record says he did", async () => {
  const { runtime, store } = await start();
  try {
    const booked = await runtime.call("booking.make", { slot: "tue-10" }, { actor: sam });
    assert.equal((booked as { label: string }).label, "Tue 10:00");
    // Booked once: the Action refuses a second booking, and a slot the week doesn't have.
    const again = runtime.call("booking.make", { slot: "tue-10" }, { actor: sam });
    await assert.rejects(again, /Tue 10:00 is taken\./);
    const sunday = runtime.call("booking.make", { slot: "sun-10" }, { actor: sam });
    await assert.rejects(sunday, /There's no slot "sun-10"\./);

    // The record: one booking, written by Sam, and his two refused calls.
    const events = await store.events(0);
    const made = events.filter((e) => e.type === "booking.created");
    assert.deepEqual(
      made.map((e) => personOf(e.actor)),
      ["sam"],
    );
    const failed = events.filter((e) => e.type === "action.failed");
    assert.deepEqual(
      failed.map((e) => personOf(e.actor)),
      ["sam", "sam"],
    );
  } finally {
    await runtime.close();
  }
});

test("of three calls for one slot at once, one books it", async () => {
  // As on a server: four executors, each read 3 ms away. Without the transaction, all three book.
  const { runtime } = await start({ executors: 4, latency: 3 });
  try {
    const book = () => runtime.call("booking.make", { slot: "wed-15" }, { actor: sam });
    const all = await Promise.allSettled([book(), book(), book()]);
    assert.deepEqual(all.map((r) => r.status).toSorted(), ["fulfilled", "rejected", "rejected"]);
  } finally {
    await runtime.close();
  }
});
