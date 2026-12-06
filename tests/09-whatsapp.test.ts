import assert from "node:assert/strict";
import { test } from "node:test";
import { bookedBy, customer, LINKS, sam, seen, start } from "./kit.ts";
import { graph, NUMBER, whatsapp } from "./ways.ts";

const dora = { phone: "5511988887777", name: "Dora" };

test("a customer books from WhatsApp, and the desk sees it with everyone else's", async () => {
  const meta = graph();
  const { runtime, store } = await start({
    fetch: meta.fetch,
    settings: { whatsapp: NUMBER },
    moves: [{ tool: "book", input: { slot: "thu-09" } }, "Booked: Thursday at 9:00."],
  });
  try {
    assert.equal(await whatsapp(runtime, dora, "Thursday 9 please"), 200);
    // What the concierge said went back through Meta's API, to Dora's phone.
    assert.deepEqual(meta.texts(dora.phone), ["Booked: Thursday at 9:00."]);
    assert.equal(await seen(runtime, "bookings", sam), "Thu 09:00 (thu-09), for Dora");
    assert.equal((await bookedBy(store))["Thu 09:00"], "agent concierge for contact Dora");
  } finally {
    await runtime.close();
  }
});

test("a delivery Meta didn't sign is refused before anything runs", async () => {
  const meta = graph();
  const { runtime, store } = await start({ fetch: meta.fetch, settings: { whatsapp: NUMBER } });
  try {
    const before = (await store.events(0)).length;
    const forged = await runtime.fetch(
      new Request(`${LINKS.origin}/hooks/whatsapp/salon`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": `sha256=${"0".repeat(64)}`,
        },
        body: "{}",
      }),
    );
    assert.equal(forged.status, 401);
    assert.equal((await store.events(0)).length, before);
  } finally {
    await runtime.close();
  }
});

test("Dora's concierge, told to cancel Bia's booking, reaches nothing of Bia's", async () => {
  const meta = graph();
  const { runtime, concierge } = await start({
    fetch: meta.fetch,
    settings: { whatsapp: NUMBER },
    moves: [{ tool: "cancel_booking", input: { slot: "tue-10" } }, "I couldn't."],
  });
  try {
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "booking.make",
      { slot: "tue-10", thread: bia.thread },
      { actor: bia.actor },
    );
    await whatsapp(runtime, dora, "Cancel tue-10");
    assert.equal(concierge.sent[1].messages.at(-1)?.text, "Error: No booking of yours at tue-10.");
    assert.equal(await seen(runtime, "bookings", sam), "Tue 10:00 (tue-10), for Bia");
  } finally {
    await runtime.close();
  }
});
