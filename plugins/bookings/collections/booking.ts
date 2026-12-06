import { defineCollection } from "pairz";
import type { Thread } from "pairz/plugins/agents";
import { slotsOf } from "../lib/slots.ts";

/** A booking: one slot of the salon's week, taken. */
export interface Booking {
  /** The slot's id, as the salon's week names it: `tue-10`. */
  slot: string;
  /** How the slot reads: `Tue 10:00`. */
  label: string;
  /** The space it's booked in: the desk. */
  in: string;
  /** The chat it was booked in, a customer's: whoever reaches the chat reaches the booking. */
  thread?: string;
  /** Whom it's for, when staff book a walk-in. */
  name?: string;
}

/** A booking as its reader sees it, with whom it's for. */
export type Listed = Booking & { _id: string; for: string };

export default defineCollection<Booking>({
  queries: {
    /** The bookings the reader reaches, in the order of the salon's week, and whom each is for. */
    list: async (bookings, _params, ctx): Promise<Listed[]> => {
      const week = Object.keys(slotsOf(ctx));
      const chats = ctx.db.collection<Thread>("thread");
      // Whom it's for: the name staff gave, else its chat's title, else a walk-in.
      const forOf = async (b: Booking) =>
        b.name ?? (b.thread && (await chats.findOne({ _id: b.thread }))?.title) ?? "a walk-in";
      const found = await bookings.find({});
      const listed = await Promise.all(found.map(async (b) => ({ ...b, for: await forOf(b) })));
      return listed.toSorted((a, b) => week.indexOf(a.slot) - week.indexOf(b.slot));
    },
  },
});
