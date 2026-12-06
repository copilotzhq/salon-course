import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import process from "node:process";
import { createRuntime, definePlugin } from "pairz";
import { memoryStore } from "pairz/stores/memory";
import { bundle, listen } from "pairz/web/node";
import { webPage } from "pairz/web/server";
import { openDesk, plugins } from "./app.ts";
import { widgets } from "./widgets.ts";

// This machine's settings (OPENAI_API_KEY=…), from .env when there is one.
if (existsSync(".env")) process.loadEnvFile();

const page = definePlugin({
  name: "page",
  resources: {
    page: { title: "The salon", code: () => bundle(new URL("./browser.tsx", import.meta.url)) },
  },
});
const port = Number(process.env.PORT ?? 8080);
// Where the app is: this machine, unless SALON_ORIGIN says (a tunnel's https address).
const origin = process.env.SALON_ORIGIN || `http://127.0.0.1:${port}`;
// What MCP's ids are sealed with: 32 bytes or more. A new one each start, unless set.
const secret = process.env.SALON_SECRET || randomBytes(32).toString("hex");
// A WhatsApp number, when all four of Meta's settings are there.
const meta = {
  phoneId: process.env.WHATSAPP_PHONE_ID ?? "",
  token: process.env.WHATSAPP_TOKEN ?? "",
  secret: process.env.WHATSAPP_SECRET ?? "",
  verify: process.env.WHATSAPP_VERIFY ?? "",
};
const number = Object.values(meta).every(Boolean) ? meta : undefined;
const runtime = await createRuntime({
  store: memoryStore(),
  plugins: [
    ...plugins({
      links: { origin, secret },
      openai: process.env.OPENAI_API_KEY,
      widgets,
      ...(number ? { whatsapp: number } : {}),
    }),
    webPage,
    page,
  ],
});
await openDesk(runtime);
const server = await listen(runtime.fetch, { hostname: "127.0.0.1", port });
console.log(`The salon on ${server.url}`);
console.log(`MCP at ${origin}/mcp/salon`);
if (number) console.log(`WhatsApp's webhook at ${origin}/hooks/whatsapp/salon`);
