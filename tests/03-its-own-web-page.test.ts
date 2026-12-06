import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type Actor, connect, definePlugin, type Runtime, setClientAddress } from "pairz";
import { bundle } from "pairz/web/node";
import { webPage } from "pairz/web/server";
import { DESK } from "../app.ts";
import { front } from "../front.ts";
import { customer, sam, start } from "./kit.ts";

const ORIGIN = "http://127.0.0.1:8080";

/** What the Bookings tab hands its component: its buttons are these. */
type Tab = ReactElement<{
  book(slot: string): Promise<unknown>;
  cancel(slot: string): Promise<unknown>;
}>;

/** A space's Bookings tab, observed as `actor`, at the desk: its text now, and its buttons. */
function tab(runtime: Runtime, actor: Actor) {
  const page = runtime.observe<ReactNode>(
    "panel:bookings",
    { _id: DESK },
    {
      actor,
      viewer: { name: actor.id },
      hints: { in: DESK },
    },
  );
  const now = () => {
    const shown = page.get();
    assert.equal(shown.status, "ready");
    return (shown as { value: Tab }).value;
  };
  return {
    ready: page.ready,
    // What it says, line by line: the toolkit's markup, without its tags and styles.
    text: () =>
      renderToStaticMarkup(now())
        .replace(/<style[^>]*>[^<]*<\/style>/g, "")
        .replace(/<[^>]+>/g, "\n")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    buttons: () => now().props,
    close: () => page.close(),
  };
}

test("the page is served, with the salon's code", async () => {
  const page = definePlugin({
    name: "page",
    resources: {
      page: { title: "The salon", code: () => bundle(new URL("../browser.tsx", import.meta.url)) },
    },
  });
  const { runtime } = await start({ plugins: [webPage, page] });
  try {
    const html = await (await runtime.fetch(new Request(`${ORIGIN}/`))).text();
    assert.match(html, /<title>The salon<\/title>/);
    const src = /<script type="module" src="([^"]+)"/.exec(html)![1];
    assert.equal((await runtime.fetch(new Request(`${ORIGIN}${src}`))).status, 200);
  } finally {
    await runtime.close();
  }
});

test("the desk's Bookings tab: every booking, live, and its buttons are the Actions", async () => {
  const { runtime } = await start({ plugins: front });
  try {
    const desk = tab(runtime, sam);
    await desk.ready;
    assert.ok(desk.text().includes("No bookings yet."));

    // Sam presses Book on Tue 10:00: a walk-in, at the desk.
    await desk.buttons().book("tue-10");
    // A customer books from her chat, elsewhere: the tab follows, without asking again.
    const bia = await customer(runtime, "Bia");
    await runtime.call(
      "booking.make",
      { slot: "wed-15", thread: bia.thread },
      { actor: bia.actor },
    );
    await runtime.idle();
    const shown = desk.text();
    assert.deepEqual(shown.slice(0, 7), [
      "Bookings",
      "Tue 10:00",
      "for a walk-in",
      "Cancel",
      "Wed 15:00",
      "for Bia",
      "Cancel",
    ]);

    // Cancel, on the walk-in: Tue 10:00 is free again.
    await desk.buttons().cancel("tue-10");
    await runtime.idle();
    assert.ok(!desk.text().includes("for a walk-in"));
    assert.ok(desk.text().join(" ").includes("Free Tue 10:00 Book"));
    desk.close();

    // Someone signed in who isn't staff reaches none of it.
    const eve = tab(runtime, { kind: "person", id: "eve" });
    await eve.ready;
    assert.ok(eve.text().includes("No bookings yet."));
    eve.close();
  } finally {
    await runtime.close();
  }
});

test("a browser signed in as Sam reads the bookings, and can't write one around the Actions", async () => {
  const { runtime } = await start({ plugins: front });
  try {
    await runtime.call("booking.make", { slot: "tue-10", name: "Rui" }, { actor: sam });
    // Sam signs in by name, on this machine, and connects as the page does, with his cookie.
    let cookie = "";
    const fetch: typeof globalThis.fetch = async (input, init) => {
      const request = new Request(input, init);
      if (cookie) request.headers.set("cookie", cookie);
      const response = await runtime.fetch(setClientAddress(request, "127.0.0.1"));
      cookie = response.headers.getSetCookie()[0]?.split(";")[0] ?? cookie;
      return response;
    };
    const signedIn = await fetch(`${ORIGIN}/signin/dev`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ name: "sam" }),
    });
    assert.equal(signedIn.status, 200);
    const browser = await connect(ORIGIN, { over: "http", fetch, plugins: front });
    try {
      // The rule speaks for bookings' reads: he reads the desk's, as the page would.
      const read = await browser.db.collection("booking").find({});
      assert.deepEqual(
        read.map((b) => b.label),
        ["Tue 10:00"],
      );
      // A write from outside skips the Action, and slot_taken with it: the guard refuses it.
      const around = { slot: "tue-11", label: "Tue 11:00", in: DESK };
      await assert.rejects(
        browser.db.collection("booking").insertOne(around),
        /Bookings change through their Actions/,
      );
    } finally {
      await browser.close();
    }
  } finally {
    await runtime.close();
  }
});
