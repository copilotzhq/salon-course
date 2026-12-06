import { defineCollection } from "pairz";
import { slotsOf } from "../lib/slots.ts";

/** A booking: one slot of the salon's week, taken. */
export interface Booking {
  /** The slot's id, as the salon's week names it: `tue-10`. */
  slot: string;
  /** How the slot reads: `Tue 10:00`. */
  label: string;
}

export default defineCollection<Booking>({
  queries: {
    /** The bookings, in the order of the salon's week. */
    list: async (bookings, _params, ctx) => {
      const week = Object.keys(slotsOf(ctx));
      const found = await bookings.find({});
      return found.toSorted((a, b) => week.indexOf(a.slot) - week.indexOf(b.slot));
    },
  },
});
