import { defineCollection } from "pairz";
import { slotsOf } from "../lib/slots.ts";

/**
 * A slot taken (its `_id` is the slot's: `tue-10`), and the booking that took it. No rule speaks
 * for it, so only the plugin's code reads it: a customer learns a slot is gone, never whose it is.
 */
export interface SlotTaken {
  /** The booking that took it. */
  booking: string;
}

/** A slot nobody has booked yet. */
export type Free = { slot: string; label: string };

export default defineCollection<SlotTaken>({
  queries: {
    /** The free slots, in the order of the salon's week. */
    free: async (taken, _params, ctx): Promise<Free[]> => {
      const gone = new Set((await taken.find({})).map((t) => t._id));
      const week = Object.entries(slotsOf(ctx));
      return week.filter(([slot]) => !gone.has(slot)).map(([slot, label]) => ({ slot, label }));
    },
  },
});
