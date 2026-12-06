import { type Actor, definePlugin, type Plugin, type Runtime } from "pairz";
import { access, devSignIn } from "pairz/plugins/access";
import { chat } from "pairz/plugins/agents";
import { models } from "pairz/plugins/models";
import bookings from "#pairz/plugins/bookings/mod.ts";

/** The salon's space: staff are its members, and every customer's chat is there. */
export const DESK = "desk";

/** The salon's own settings, last: a later plugin's resources patch an earlier one's. */
const salon = definePlugin({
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
  },
});

/** Every plugin the salon runs, in order: the server, the scripts and the tests run this list. */
export function plugins(): Plugin[] {
  return [models, chat, ...access, devSignIn, bookings, salon];
}

/** Sam, and the desk he manages: staff are its members. */
export async function openDesk(runtime: Runtime): Promise<void> {
  const sam: Actor = { kind: "person", id: "sam" };
  await runtime.call("person.set", { person: "sam", name: "Sam" });
  await runtime.call("space.create", { id: DESK, name: "Front desk" }, { actor: sam });
}
