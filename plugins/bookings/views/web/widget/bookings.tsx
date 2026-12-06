import type { ViewContext } from "pairz";
import type { Listed } from "../../../collections/booking.ts";
import type { Free } from "../../../collections/slot_taken.ts";
import { Salon } from "../../../lib/web/salon.tsx";

/**
 * The bookings in an assistant (ChatGPT, Claude), under a tool's answer: as the conversation's
 * contact sees them. Its item is the tool's call; its chat is the conversation's, and a slot
 * booked here goes in it.
 */
export default function bookings(_call: unknown, ctx: ViewContext) {
  const thread = ctx.hints.thread as string;
  return (
    <Salon
      title="Your bookings"
      bookings={ctx.db.collection("booking").query<Listed[]>("list").value ?? []}
      free={ctx.db.collection("slot_taken").query<Free[]>("free").value ?? []}
      book={(slot) => ctx.call("booking.make", { slot, thread })}
      cancel={(slot) => ctx.call("booking.cancel", { slot })}
    />
  );
}
