import { definePlugin, type Plugin } from "pairz";
import { spacesWeb } from "pairz/plugins/access/web";
import { chatWeb } from "pairz/plugins/agents/web";
import { webShell } from "pairz/plugins/interfaces/web";
import bookings from "#pairz/plugins/bookings/web.ts";
import site from "#pairz/plugins/site/web.ts";

/** What the sign-in page says beside its form: the app's words, not a plugin's. */
const words = definePlugin({
  name: "salon-words",
  resources: { signInPage: { about: { headline: "The salon,", quiet: "for its staff." } } },
});

/** The plugins the page runs: Pairz's shell, chats and spaces, then the salon's. */
export const front: Plugin[] = [webShell, chatWeb, spacesWeb, bookings, words];

/** The plugins the site runs for its visitors: bookings', and the site's own page (`web.shell`). */
export const visit: Plugin[] = [bookings, site];
