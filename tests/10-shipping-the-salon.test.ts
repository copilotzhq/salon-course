import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { createRuntime, definePlugin } from "pairz";
import { captureEmail } from "pairz/plugins/access/email";
import { tempDir } from "pairz/testing";
import { openDesk, plugins } from "../app.ts";
import { openStorage } from "../store.ts";
import { LINKS, sam, seen } from "./kit.ts";
import { assistant } from "./ways.ts";

/** The salon as server.ts opens it, on the store the environment says, with a secret. */
async function open(env: Record<string, string>, secret = LINKS.secret) {
  const { store } = await openStorage(env);
  const runtime = await createRuntime({ store, plugins: plugins({ links: { ...LINKS, secret } }) });
  await openDesk(runtime);
  return runtime;
}

test("kept: the bookings outlive the process, the desk is made once, a conversation stays itself", async () => {
  const env = { SALON_DATA: join(tempDir(), "salon.sqlite") };
  const first = await open(env);
  await first.call("booking.make", { slot: "tue-10", name: "Rui" }, { actor: sam });
  await assistant(first, "conversation-1").call("book", { slot: "wed-15" });
  await first.close();

  // Opened again: the same bookings, and the desk wasn't made twice.
  const second = await open(env);
  try {
    assert.equal(
      await seen(second, "bookings", sam),
      "Tue 10:00 (tue-10), for Rui\nWed 15:00 (wed-15), for Assistant",
    );
    const asked = await assistant(second, "conversation-1").call("my_bookings");
    assert.equal(asked.text, "Wed 15:00 (wed-15), for Assistant");
  } finally {
    await second.close();
  }
  // With another secret, the same conversation is someone new.
  const third = await open(env, "another-secret-for-the-salon-0123456789");
  try {
    assert.equal(
      (await assistant(third, "conversation-1").call("my_bookings")).text,
      "No bookings.",
    );
  } finally {
    await third.close();
  }
});

test("online: no dev sign-in, Sam invited by email, and nobody signs up", async () => {
  // As at a public origin with Resend's settings, Resend played by Pairz's capture adapter.
  const inbox = captureEmail();
  const capture = definePlugin({
    name: "test-mail",
    resources: { email: { adapter: "capture", capture: { allowPublicOrigin: true } } },
    adapters: { email: { capture: inbox } },
  });
  const links = { ...LINKS, origin: "https://salon.example" };
  const runtime = await createRuntime({
    store: (await openStorage({ SALON_DATA: join(tempDir(), "salon.sqlite") })).store,
    plugins: [
      ...plugins({ links, email: { apiKey: "not-a-key", from: "The salon <desk@salon.example>" } }),
      capture,
    ],
  });
  try {
    await openDesk(runtime, { email: "sam@salon.example" });
    const [invitation] = inbox.messages;
    assert.equal(invitation.to, "sam@salon.example");
    assert.match(invitation.text ?? "", /https:\/\/salon\.example\/#email-invite=/);

    const ask = (path: string, body: unknown) =>
      runtime.fetch(
        new Request(`${links.origin}${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: links.origin },
          body: JSON.stringify(body),
        }),
      );
    // No dev sign-in at a public origin, and no account made by anyone who asks.
    assert.equal((await ask("/signin/dev", { name: "sam" })).status, 404);
    const signUp = await ask("/signin/email/sign-up", {
      email: "eve@example.com",
      password: "x".repeat(12),
    });
    assert.equal(signUp.status, 403);
    assert.match(await signUp.text(), /Accounts here are made by invitation/);
  } finally {
    await runtime.close();
  }
});
