import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import process from "node:process";
import { createRuntime, definePlugin, loopback } from "pairz";
import { bundle, serve } from "pairz/web/node";
import { webPage } from "pairz/web/server";
import { openDesk, plugins } from "./app.ts";
import { openStorage } from "./store.ts";
import { widgets } from "./widgets.ts";

// This machine's settings (OPENAI_API_KEY=…), from .env when there is one.
if (existsSync(".env")) process.loadEnvFile();

const env = process.env;
const port = Number(env.PORT ?? 8080);
// Where the app is: this machine, unless SALON_ORIGIN says (its public https address).
const origin = env.SALON_ORIGIN || `http://127.0.0.1:${port}`;
const local = loopback(new URL(origin).hostname);
// What MCP's and the site's ids are sealed with (32 bytes or more). Kept, a conversation stays
// itself from one start to the next; new each start, every assistant's and visitor's starts over.
const secret = env.SALON_SECRET || randomBytes(32).toString("hex");
if (!env.SALON_SECRET) console.warn("No SALON_SECRET: assistants' and visitors' chats start over.");
// A WhatsApp number, when all four of Meta's settings are there.
const meta = {
  phoneId: env.WHATSAPP_PHONE_ID ?? "",
  token: env.WHATSAPP_TOKEN ?? "",
  secret: env.WHATSAPP_SECRET ?? "",
  verify: env.WHATSAPP_VERIFY ?? "",
};
const number = Object.values(meta).every(Boolean) ? meta : undefined;
// Online, staff sign in by email: Sam's address, and Resend's key and sender.
const resend = {
  email: env.SALON_STAFF ?? "",
  apiKey: env.RESEND_API_KEY ?? "",
  from: env.SALON_FROM ?? "",
};
const staff = !local && Object.values(resend).every(Boolean) ? resend : undefined;

const page = definePlugin({
  name: "page",
  resources: {
    page: { title: "The salon", code: () => bundle(new URL("./browser.tsx", import.meta.url)) },
  },
});
const storage = await openStorage(env);
const stopping = new AbortController();
process.once("SIGINT", () => stopping.abort());
process.once("SIGTERM", () => stopping.abort());

// It listens first, takes the store's lease (PostgreSQL's), then opens the salon.
const { server } = await serve(
  async () => {
    const runtime = await createRuntime({
      store: storage.store,
      plugins: [
        ...plugins({
          links: { origin, secret },
          openai: env.OPENAI_API_KEY,
          widgets,
          ...(number ? { whatsapp: number } : {}),
          ...(staff ? { email: { apiKey: staff.apiKey, from: staff.from } } : {}),
          // Behind the platform's proxy, a caller is the address it appended last.
          ...(local
            ? {}
            : { caller: { header: "x-forwarded-for", hops: Number(env.SALON_HOPS ?? 1) } }),
        }),
        webPage,
        page,
      ],
    });
    await openDesk(runtime, staff);
    return runtime;
  },
  {
    hostname: local ? "127.0.0.1" : "0.0.0.0",
    port,
    signal: stopping.signal,
    ...(storage.hold ? { hold: storage.hold } : {}),
    stopped: (code) => void storage.close().finally(() => process.exit(code)),
  },
);
console.log(`The salon on ${server.url}`);
console.log(`MCP at ${origin}/mcp/salon`);
if (number) console.log(`WhatsApp's webhook at ${origin}/hooks/whatsapp/salon`);
