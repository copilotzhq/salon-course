import type { ViewContext } from "pairz";
import type { Listed } from "../../../collections/booking.ts";
import type { Free } from "../../../collections/slot_taken.ts";
import { Salon } from "../../../lib/web/salon.tsx";

/** A customer's bookings, beside their chat (its `_id`): a slot booked here goes in that chat. */
export default function myBookings(chat: { _id: string }, ctx: ViewContext) {
  return (
    <Salon
      title="Your bookings"
      bookings={ctx.db.collection("booking").query<Listed[]>("list").value ?? []}
      free={ctx.db.collection("slot_taken").query<Free[]>("free").value ?? []}
      book={(slot) => ctx.call("booking.make", { slot, thread: chat._id })}
      cancel={(slot) => ctx.call("booking.cancel", { slot })}
    />
  );
}
