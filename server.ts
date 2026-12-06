import { existsSync } from "node:fs";
import process from "node:process";
import { createRuntime, definePlugin } from "pairz";
import { memoryStore } from "pairz/stores/memory";
import { bundle, listen } from "pairz/web/node";
import { webPage } from "pairz/web/server";
import { openDesk, plugins } from "./app.ts";

// This machine's settings (OPENAI_API_KEY=…), from .env when there is one.
if (existsSync(".env")) process.loadEnvFile();

const page = definePlugin({
  name: "page",
  resources: {
    page: { title: "The salon", code: () => bundle(new URL("./browser.tsx", import.meta.url)) },
  },
});
const runtime = await createRuntime({
  store: memoryStore(),
  plugins: [...plugins({ openai: process.env.OPENAI_API_KEY }), webPage, page],
});
await openDesk(runtime);
const port = Number(process.env.PORT ?? 8080);
const server = await listen(runtime.fetch, { hostname: "127.0.0.1", port });
console.log(`The salon on ${server.url}`);
