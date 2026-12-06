import { defineAction, failure } from "pairz";
import { slotsOf } from "../lib/slots.ts";

type Input = {
  /** A slot's id, as the salon's week names it: `tue-10`. */
  slot: string;
};

/** A slot is booked once: a rule the schema can't say, so an Action, the one way to book. */
export default defineAction({
  description: "Books a free slot",
  // The look and the write are one step: of two calls at once, one books the slot.
  transaction: true,
  run: async (ctx, input: Input) => {
    const label = slotsOf(ctx)[input.slot];
    if (!label) throw failure("not_found", `There's no slot "${input.slot}".`, { public: true });
    const bookings = ctx.db.collection("booking");
    if (await bookings.findOne({ slot: input.slot })) {
      throw failure("taken", `${label} is taken.`, { public: true });
    }
    const { insertedId } = await bookings.insertOne({ slot: input.slot, label });
    return { booking: insertedId, label };
  },
});
