import assert from "node:assert/strict";
import { test } from "node:test";
import { widgets } from "../widgets.ts";
import { bookedBy, sam, seen, start } from "./kit.ts";
import { assistant } from "./ways.ts";

/** What a tool's answer gives its widget: the View, its reads (answered), and its grant. */
type Widget = {
  view: string;
  hints: { thread: string };
  viewer: { kind: string };
  reads: [string, { value: unknown }][];
  grant: string;
  tools: Record<string, string>;
};

test("the widget comes with what it reads, answered as the conversation's contact", async () => {
  const { runtime } = await start({ settings: { widgets } });
  try {
    const one = assistant(runtime, "conversation-1");
    await assistant(runtime, "conversation-2").call("book", { slot: "tue-10" });
    const { answer } = await one.call("book", { slot: "wed-15" });
    const widget = answer.result!._meta!["pairz/widget"] as Widget;
    assert.equal(widget.view, "widget:bookings");
    assert.equal(widget.viewer.kind, "contact");
    // What the View reads, answered already: only this conversation's booking.
    const value = (query: string) => widget.reads.find(([key]) => key.includes(query))![1].value;
    assert.deepEqual(
      (value("list") as { label: string }[]).map((b) => b.label),
      ["Wed 15:00"],
    );
    assert.deepEqual(
      (value("free") as { slot: string }[]).map((s) => s.slot),
      ["tue-11", "thu-09", "fri-14", "sat-10"],
    );
    // The model reads only the text: the grant isn't in it.
    assert.ok(!JSON.stringify(answer.result!.content).includes(widget.grant));

    // The page the assistant draws it in: one file, the widget's code in it.
    const tools = (await one.rpc("tools/list")).result!.tools!;
    const ui = tools.find((t) => t.name === "book")!._meta!.ui as { resourceUri: string };
    const [page] = (await one.rpc("resources/read", { uri: ui.resourceUri })).result!.contents!;
    assert.equal(page.mimeType, "text/html;profile=mcp-app");
    assert.match(page.text, /<div id="app"><\/div>/);
  } finally {
    await runtime.close();
  }
});

test("its buttons are the same Actions, pressed with the widget's grant, never by the model", async () => {
  const { runtime, store } = await start({ settings: { widgets } });
  try {
    const one = assistant(runtime, "conversation-1");
    const { answer } = await one.call("my_bookings");
    const widget = answer.result!._meta!["pairz/widget"] as Widget;

    // Its Book button: booking.make, as the conversation's contact, in its chat, with the grant.
    const pressed = await one.call(widget.tools["booking.make"], {
      slot: "thu-09",
      thread: widget.hints.thread,
      _grant: widget.grant,
    });
    assert.equal(pressed.text, "Done in the widget.");
    assert.equal((await one.call("my_bookings")).text, "Thu 09:00 (thu-09), for Assistant");
    // Without the grant, the model can't press it.
    const forged = await one.call(widget.tools["booking.make"], {
      slot: "tue-11",
      thread: widget.hints.thread,
    });
    assert.ok(forged.failed);
    assert.match(forged.text!, /only the widget calls it/);
    // Another conversation's grant doesn't press this one's buttons either.
    const other = (await assistant(runtime, "conversation-2").call("my_bookings")).answer;
    const theirs = (other.result!._meta!["pairz/widget"] as Widget).grant;
    const crossed = await one.call(widget.tools["booking.cancel"], {
      slot: "thu-09",
      _grant: theirs,
    });
    assert.ok(crossed.failed);
    assert.match(crossed.text!, /only the widget calls it/);

    // The desk sees the widget's booking with every other, and the record says a contact made it.
    assert.equal(await seen(runtime, "bookings", sam), "Thu 09:00 (thu-09), for Assistant");
    assert.equal((await bookedBy(store))["Thu 09:00"], "contact by mcp");
  } finally {
    await runtime.close();
  }
});
