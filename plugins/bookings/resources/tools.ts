import { tool } from "pairz/plugins/agents";

const slot = { type: "string", description: "A slot's id, as list_slots says it: wed-15" } as const;
const name = { type: "string", description: "Whom it's for, when staff book a walk-in" } as const;

/** What a model may call. What it reads back is each tool's View (views/tool/<name>.ts). */
export default {
  // Reads, as the agent's person reads.
  list_slots: tool({
    description: "Lists the salon's free slots",
    annotations: { readOnly: true },
    run: (_input, ctx) => ctx.db.collection("slot_taken").query("free"),
  }),
  my_bookings: tool({
    description: "Lists the bookings you can see from this chat",
    annotations: { readOnly: true },
    run: (_input, ctx) => ctx.db.collection("booking").query("list"),
  }),
  // The Action, given this chat, which only the tool knows: the booking goes in it.
  book: tool({
    description: "Books a free slot, in this chat",
    input: {
      type: "object",
      properties: { slot, name },
      required: ["slot"],
    },
    run: (input, ctx) => ctx.call("booking.make", { ...input, thread: ctx.thread }),
  }),
  // An Action, as a tool: its description and input are the Action's.
  cancel_booking: { action: "booking.cancel" },
};
