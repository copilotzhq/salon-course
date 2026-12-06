import { web } from "pairz/web";
import { front } from "./front.ts";

// Staff work at the desk: the page's calls are there (`in`), unless its address says otherwise.
await web({
  root: document.getElementById("app")!,
  plugins: front,
  start: async () => ({ space: "desk" }),
});
