import { definePlugin, type Plugin } from "pairz";
import { devSignIn } from "pairz/plugins/access/dev";
import { identity } from "pairz/plugins/access/identity";
import bookings from "#pairz/plugins/bookings/mod.ts";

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
  return [identity, devSignIn, bookings, salon];
}
