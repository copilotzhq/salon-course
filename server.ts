import { existsSync } from "node:fs";
import { createRuntime, definePlugin } from "pairz";
import { memoryStore } from "pairz/stores/memory";
import { bundle, listen } from "pairz/web/node";
import { webPage } from "pairz/web/server";
import { plugins } from "./app.ts";

// This machine's settings (OPENAI_API_KEY=…), from .env when there is one.
if (existsSync(".env")) process.loadEnvFile();

const page = definePlugin({
  name: "page",
  resources: {
    page: { title: "Orders", code: () => bundle(new URL("./browser.tsx", import.meta.url)) },
  },
});
const runtime = await createRuntime({
  store: memoryStore(),
  plugins: [...plugins(), webPage, page],
});
const server = await listen(runtime.fetch, { port: 8080 });
console.log(`Orders on ${server.url}`);
