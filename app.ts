import { type Actor, definePlugin, type Plugin, type Runtime } from "pairz";
import { access, devSignIn, email, emailSignIn } from "pairz/plugins/access";
import { chat } from "pairz/plugins/agents";
import { mcp, webLines, whatsapp } from "pairz/plugins/interfaces";
import type { Widgets } from "pairz/web/server";
import { models } from "pairz/plugins/models";
import bookings from "#pairz/plugins/bookings/mod.ts";

/** The salon's space: staff are its members, and every customer's chat is there. */
export const DESK = "desk";

/** What the host passes in: app.ts reads no environment, so tests run the same list. */
export type Settings = {
  /**
   * Where the app is, and a secret of 32 bytes or more: MCP's conversations get their ids from it.
   * The server and the tests pass it; MCP doesn't start without it.
   */
  links?: { origin: string; secret: string };
  /** OpenAI's API key: the concierge thinks with OpenAI. Without it, Pairz's offline model. */
  openai?: string;
  /** What assistants draw under a tool's answer (`widgetsOf`): without it, MCP answers in text. */
  widgets?: Widgets;
  /**
   * A WhatsApp number, open to anyone: Meta's id for it, its access token, the Meta app's secret
   * (deliveries are signed with it), and the token Meta's webhook check is answered with. `quiet`:
   * seconds a burst of messages may go on before the concierge answers them together (4).
   */
  whatsapp?: { phoneId: string; token: string; secret: string; verify: string; quiet?: number };
  /**
   * Mail through Resend: its API key, and the address it sends from. Online, staff sign in by email
   * (dev sign-in is for this machine), invited by `openDesk`; nobody signs up. Without it, mail goes
   * to the server's log, which Pairz allows only on this machine.
   */
  email?: { apiKey: string; from: string };
  /** Behind a proxy: the header it names callers by, and how many proxies append to it. */
  caller?: { header: string; hops?: number };
};

/** The salon's own settings, last: a later plugin's resources patch an earlier one's. */
function salon(settings: Settings): Plugin {
  return definePlugin({
    name: "salon",
    resources: {
      // The salon's week: each slot is booked once.
      slots: {
        "tue-10": "Tue 10:00",
        "tue-11": "Tue 11:00",
        "wed-15": "Wed 15:00",
        "thu-09": "Thu 09:00",
        "fri-14": "Fri 14:00",
        "sat-10": "Sat 10:00",
      },
      provider: settings.openai ? { openai: { apiKey: settings.openai } } : {},
      // The concierge thinks with `concierge`, a model by its alias: tests swap in a scripted one.
      model: {
        concierge: settings.openai ? { model: "openai/gpt-6-luna", effort: "low" } : "fake/echo",
      },
      ...(settings.links ? { links: settings.links } : {}),
      // An MCP server at /mcp/salon, for ChatGPT, Claude, Gemini, any MCP client. No sign-in yet:
      // each conversation is a contact, in a chat of its own at the desk.
      mcp: {
        salon: {
          in: DESK,
          // Who calls, as the desk's chats show it.
          client: "Assistant",
          title: "The salon",
          instructions: "Book the salon's slots for the person you're helping.",
          // Only these, each with its tool:<name> View: what the concierge reads is what they read.
          tools: {
            list_slots: {},
            my_bookings: { widget: "widget:bookings" },
            cancel_booking: {},
            book: { widget: "widget:bookings", invoking: "Booking…", invoked: "Booked." },
            // What the widget's buttons do: the same Actions, never the model's to call.
            book_slot: { action: "booking.make", title: "Book a slot" },
            cancel_slot: { action: "booking.cancel", title: "Cancel a booking" },
          },
        },
      },
      ...(settings.widgets ? { widgets: settings.widgets } : {}),
      // The site's chat: a visitor is a contact, in a chat of its own at the desk.
      web: { site: { in: DESK, agent: "concierge", title: "Site visitor" } },
      // Whoever writes to the number is a contact, in a chat of their own at the desk.
      ...(settings.whatsapp
        ? { whatsapp: { salon: { in: DESK, agent: "concierge", ...settings.whatsapp } } }
        : {}),
      // Through Resend with its key; without it, to the server's log, on this machine.
      email: settings.email ? { adapter: "resend", ...settings.email } : { adapter: "console" },
      emailSignIn: { app: "The salon", signUp: false },
      // Who calls, as the proxy before the app says: what the site's and MCP's limits count by.
      ...(settings.caller ? { caller: settings.caller } : {}),
    },
  });
}

/** Every plugin the salon runs, in order: the server, the scripts and the tests run this list. */
export function plugins(settings: Settings = {}): Plugin[] {
  // Every plugin, always: settings change resources, never this list. One missing a setting it
  // needs starts with that part off, and says so (dev sign-in, where the origin is public).
  return [
    models,
    chat,
    ...access,
    devSignIn,
    email,
    emailSignIn,
    mcp,
    webLines,
    whatsapp,
    bookings,
    salon(settings),
  ];
}

/**
 * Sam, and the desk he manages: staff are its members. Kept in a store, the desk is there the
 * next time, so it's made once. With his email, Sam is invited: a link where he chooses a
 * password, sent at each start until he has.
 */
export async function openDesk(runtime: Runtime, staff?: { email: string }): Promise<void> {
  const sam: Actor = { kind: "person", id: "sam" };
  await runtime.call("person.set", { person: "sam", name: "Sam" });
  await runtime
    .call("space.create", { id: DESK, name: "Front desk" }, { actor: sam })
    .catch((error) => {
      if (error.code !== "duplicate_key") throw error;
    });
  if (staff) await runtime.call("email.invite", { email: staff.email, person: "sam", name: "Sam" });
}
