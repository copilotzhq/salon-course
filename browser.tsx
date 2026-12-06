import { web } from "pairz/web";
import { front, visit } from "./front.ts";

const root = document.getElementById("app")!;
// The site's visitors come in at its root, by its chat: a visitor is a contact from then on.
if (location.pathname === "/") await web({ root, plugins: visit, arrive: { name: "site" } });
// Staff work everywhere else, signed in, at the desk unless the address says otherwise.
else await web({ root, plugins: front, start: async () => ({ space: "desk" }) });
