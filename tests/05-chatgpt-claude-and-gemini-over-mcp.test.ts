import assert from "node:assert/strict";
import { test } from "node:test";
import { definePlugin } from "pairz";
import { tool } from "pairz/plugins/agents";
import { sam, seen, start, who } from "./kit.ts";
import { assistant } from "./ways.ts";

test("an assistant books as a contact, in a chat of its own, and reaches only its bookings", async () => {
  const { runtime, store } = await start();
  try {
    const one = assistant(runtime, "conversation-1");
    const two = assistant(runtime, "conversation-2");
    const tools = (await one.rpc("tools/list")).result!.tools!;
    const listed = tools.map((t) => t.name).toSorted();
    assert.deepEqual(listed, ["book", "cancel_booking", "list_slots", "my_bookings"]);
    // cancel_booking is booking.cancel itself, listed with the Action's description and input.
    const cancelling = tools.find((t) => t.name === "cancel_booking")!;
    assert.equal(cancelling.description, "Cancels a booking, by its slot, which frees the slot");
    assert.deepEqual(cancelling.inputSchema?.required, ["slot"]);

    const booked = await one.call("book", { slot: "wed-15" });
    assert.equal(booked.text, "Booked Wed 15:00.\n\nBookings:\nWed 15:00 (wed-15), for Assistant");
    // Another conversation is another contact: it reaches none of the first one's bookings.
    assert.equal((await two.call("my_bookings")).text, "No bookings.");
    const taken = await two.call("book", { slot: "wed-15" });
    assert.ok(taken.failed);
    assert.equal(taken.text, "Wed 15:00 is taken.");
    const cancel = await two.call("cancel_booking", { slot: "wed-15" });
    assert.ok(cancel.failed);
    assert.equal(cancel.text, "No booking of yours at wed-15.");

    // The desk sees it, and the record says a contact made it, not a person.
    assert.equal(await seen(runtime, "bookings", sam), "Wed 15:00 (wed-15), for Assistant");
    const made = (await store.events(0)).find((e) => e.type === "booking.created")!;
    assert.match(who(made.actor!), /^contact /);
  } finally {
    await runtime.close();
  }
});

test("a client that names no conversation is handed one, and keeps it by passing it back", async () => {
  const { runtime } = await start();
  try {
    const client = assistant(runtime);
    const first = await client.call("book", { slot: "thu-09" });
    const [, chat] = /\n\nchat: (\S+)$/.exec(first.text!)!;
    // With the handle, the same conversation; without one, a new one.
    assert.equal(
      (await client.call("my_bookings", { chat })).text,
      "Thu 09:00 (thu-09), for Assistant",
    );
    assert.match((await client.call("my_bookings")).text!, /^No bookings\.\n\nchat: /);
  } finally {
    await runtime.close();
  }
});

test("a tool the server lists needs its View, or the salon doesn't start", async () => {
  const extra = definePlugin({
    name: "extra",
    resources: {
      tools: { refund: tool({ description: "Refunds a booking", run: () => "Refunded." }) },
      mcp: { salon: { tools: { refund: {} } } },
    },
  });
  // No tool:refund View: what a model outside would read of it. So it doesn't start.
  await assert.rejects(start({ plugins: [extra] }), /offers "refund" without its tool:refund View/);
});
