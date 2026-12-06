import { defineAction, failure } from "pairz";

type Input = {
  /** The booked slot's id: `tue-10`. A slot is booked once, so it names the booking. */
  slot: string;
};

/** Cancelling deletes the booking and frees its slot: writes that must agree, so an Action. */
export default defineAction({
  description: "Cancels a booking, by its slot, which frees the slot",
  transaction: true,
  run: async (ctx, input: Input) => {
    // Someone else's booking isn't found: the rules keep it out of the read.
    const found = await ctx.db.collection("booking").findOne({ slot: input.slot });
    if (!found) {
      throw failure("not_found", `No booking of yours at ${input.slot}.`, { public: true });
    }
    await ctx.db.collection("booking").deleteOne({ _id: found._id });
    await ctx.db.collection("slot_taken").deleteOne({ _id: input.slot });
    return { cancelled: found._id, label: found.label };
  },
});
