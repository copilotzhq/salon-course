import { defineAction, failure } from "pairz";
import type { Thread } from "pairz/plugins/agents";
import { slotsOf } from "../lib/slots.ts";

type Input = {
  /** A slot's id, as the salon's week names it: `tue-10`. */
  slot: string;
  /** The chat to book it in, a customer's. Without one, it's booked where the call is. */
  thread?: string;
  /**
   * Whom it's for, when staff book a walk-in.
   * @maxLength 80
   */
  name?: string;
};

/** A slot is booked once: a rule the schema can't say, so an Action, the one way to book. */
export default defineAction({
  description: "Books a free slot, in a customer's chat, or where the caller is for a walk-in",
  // The look and the writes are one step: of two calls at once, one books the slot.
  transaction: true,
  run: async (ctx, input: Input) => {
    const label = slotsOf(ctx)[input.slot];
    if (!label) throw failure("not_found", `There's no slot "${input.slot}".`, { public: true });
    // A chat the caller doesn't reach reads as none: the rules filtered it out.
    const chats = ctx.db.collection<Thread>("thread");
    const chat = input.thread ? await chats.findOne({ _id: input.thread }) : null;
    if (input.thread && !chat) {
      throw failure("not_found", "That chat isn't one of yours.", { public: true });
    }
    // In a chat, where the chat is. Without one, where the call is (`ctx.in`): a walk-in.
    const where = chat?.in ?? ctx.in;
    if (!where) throw failure("invalid", "Book in a chat, or from a space.", { public: true });
    // Whether a slot is free is the salon's to know, not in anyone's bookings.
    const taken = ctx.db.collection("slot_taken");
    if (await taken.findOne({ _id: input.slot })) {
      throw failure("taken", `${label} is taken.`, { public: true });
    }
    const { insertedId } = await ctx.db.collection("booking").insertOne({
      slot: input.slot,
      label,
      in: where,
      ...(chat ? { thread: chat._id } : {}),
      ...(input.name ? { name: input.name } : {}),
    });
    await taken.insertOne({ _id: input.slot, booking: insertedId });
    return { booking: insertedId, label };
  },
});
