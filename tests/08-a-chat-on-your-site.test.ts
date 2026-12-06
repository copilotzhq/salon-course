import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { visit } from "../front.ts";
import { bookedBy, customer, sam, seen, start } from "./kit.ts";
import { visitor } from "./ways.ts";

test("a visitor chats, books beside the chat, and sees only theirs", async () => {
  const { runtime, store } = await start({
    moves: [{ tool: "list_slots" }, "Tuesday 11:00 and Thursday 9:00 are free."],
  });
  try {
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "booking.make",
      { slot: "tue-10", thread: bia.thread },
      { actor: bia.actor },
    );

    const site = await visitor(runtime, "198.51.100.7", visit);
    // Its first message: a customer now, in a chat of its own, answered by the concierge.
    const { thread } = await site.call<{ thread: string }>("chat.send", {
      text: "Hi, what's free?",
    });
    await runtime.idle();
    // The Book button beside the chat: the same Action, into the visitor's own chat.
    await site.call("booking.make", { slot: "tue-11", thread });

    // The page, as the visitor's browser draws it: their chat, beside their bookings.
    const page = site.observe<ReactNode>("web.shell", { path: "/" }, { viewer: site.viewer });
    const shown = await page.ready;
    page.close();
    assert.equal(shown.status, "ready");
    const html = renderToStaticMarkup(shown.status === "ready" ? shown.value : null);
    assert.match(html, /Hi, what&#x27;s free\?/);
    assert.match(html, /Tuesday 11:00 and Thursday 9:00 are free\./);
    assert.match(html, /Tue 11:00/);
    assert.doesNotMatch(html, /for Bia/, "Bia's booking isn't the visitor's to see");
    assert.doesNotMatch(html, /list_slots/, "the concierge's steps aren't the visitor's to see");

    // Nor can it change a booking around the Actions, even its own: the guard refuses it.
    await assert.rejects(
      site.db.collection("booking").updateOne({ thread }, { $set: { label: "Tue 11:30" } }),
      /Bookings change through their Actions/,
    );
    await site.close();

    // The desk sees it with everyone else's, and the record says a contact came in by the web.
    assert.equal(
      await seen(runtime, "bookings", sam),
      "Tue 10:00 (tue-10), for Bia\nTue 11:00 (tue-11), for Site visitor",
    );
    assert.equal((await bookedBy(store))["Tue 11:00"], "contact by web");
  } finally {
    await runtime.close();
  }
});

test("a visitor can't reach Bia's booking, by the chat or by the Action", async () => {
  const { runtime, concierge } = await start({
    moves: [{ tool: "cancel_booking", input: { slot: "tue-10" } }, "I couldn't."],
  });
  try {
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "booking.make",
      { slot: "tue-10", thread: bia.thread },
      { actor: bia.actor },
    );
    const site = await visitor(runtime, "198.51.100.7", visit);
    await site.call("chat.send", { text: "Cancel tue-10." });
    await runtime.idle();
    assert.equal(concierge.sent[1].messages.at(-1)?.text, "Error: No booking of yours at tue-10.");
    await assert.rejects(site.call("booking.cancel", { slot: "tue-10" }), /No booking of yours/);
    await site.close();
    assert.equal(await seen(runtime, "bookings", sam), "Tue 10:00 (tue-10), for Bia");
  } finally {
    await runtime.close();
  }
});
