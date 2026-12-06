import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement, ReactNode } from "react";
import type { Actor } from "pairz";
import { DESK } from "../app.ts";
import { front } from "../front.ts";
import type { Listed } from "../plugins/bookings/collections/booking.ts";
import { bookedBy, customer, sam, seen, start } from "./kit.ts";
import { assistant } from "./ways.ts";

/** What the desk's Bookings tab hands its component: what it shows, and its buttons. */
type Tab = ReactElement<{ bookings: Listed[]; book(slot: string): Promise<unknown> }>;

test("the same bookings, live, from every way in, and the record says who acted for whom", async () => {
  const { runtime, store } = await start({
    plugins: front,
    moves: [{ tool: "book", input: { slot: "tue-11" } }, "Booked: Tuesday at 11:00."],
  });
  try {
    // The desk's Bookings tab, open on Sam's screen the whole time.
    const desk = runtime.observe<ReactNode>(
      "panel:bookings",
      { _id: DESK },
      {
        actor: sam,
        viewer: { name: "sam" },
        hints: { in: DESK },
      },
    );
    await desk.ready;
    const tab = () => (desk.get() as { value: Tab }).value.props;

    // 1. The web page: Sam presses Book, for a walk-in.
    await tab().book("tue-10");
    // 2. The salon's own agent, in a customer's chat.
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "chat.send",
      { thread: bia.thread, text: "Tuesday 11?" },
      { actor: bia.actor },
    );
    await runtime.idle();
    // 3. An assistant, over MCP.
    await assistant(runtime, "conversation-1").call("book", { slot: "wed-15" });

    // The desk's tab followed each one, as it happened: nobody asked it again.
    await runtime.idle();
    assert.deepEqual(
      tab().bookings.map((b) => `${b.label}, for ${b.for}`),
      ["Tue 10:00, for a walk-in", "Tue 11:00, for Bia", "Wed 15:00, for Assistant"],
    );
    desk.close();

    // The record: who made each, and for whom.
    assert.deepEqual(await bookedBy(store), {
      "Tue 10:00": "person sam",
      "Tue 11:00": "agent concierge for contact Bia",
      "Wed 15:00": "contact by mcp",
    });
  } finally {
    await runtime.close();
  }
});

test("the rules hold at every way in: nobody else can see or cancel Bia's booking", async () => {
  const { runtime, store, concierge } = await start({
    moves: [{ tool: "cancel_booking", input: { slot: "tue-10" } }, "I couldn't."],
  });
  try {
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "booking.make",
      { slot: "tue-10", thread: bia.thread },
      { actor: bia.actor },
    );
    const refused = /No booking of yours at tue-10/;

    // The web page: someone signed in who isn't staff.
    const eve: Actor = { kind: "person", id: "eve", in: DESK };
    await assert.rejects(
      runtime.call("booking.cancel", { slot: "tue-10" }, { actor: eve }),
      refused,
    );
    assert.equal(await seen(runtime, "bookings", eve), "No bookings.");
    // The salon's own agent, working for another customer.
    const caio = await customer(runtime, "Caio");
    await runtime.call(
      "chat.send",
      { thread: caio.thread, text: "Cancel tue-10." },
      { actor: caio.actor },
    );
    await runtime.idle();
    assert.equal(concierge.sent[1].messages.at(-1)?.text, "Error: No booking of yours at tue-10.");
    // An assistant, over MCP.
    const chatgpt = assistant(runtime, "conversation-1");
    assert.match((await chatgpt.call("cancel_booking", { slot: "tue-10" })).text!, refused);
    assert.equal((await chatgpt.call("book", { slot: "tue-10" })).text, "Tue 10:00 is taken.");
    assert.equal((await chatgpt.call("my_bookings")).text, "No bookings.");

    // Bia's booking stands, and the record has nothing else.
    assert.equal(await seen(runtime, "bookings", sam), "Tue 10:00 (tue-10), for Bia");
    assert.deepEqual(
      (await store.events(0)).filter((e) => e.type.startsWith("booking.")).map((e) => e.type),
      ["booking.created"],
    );
  } finally {
    await runtime.close();
  }
});
