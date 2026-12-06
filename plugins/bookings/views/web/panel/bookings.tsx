import type { ViewContext } from "pairz";
import type { Listed } from "../../../collections/booking.ts";
import type { Free } from "../../../collections/slot_taken.ts";
import { Salon } from "../../../lib/web/salon.tsx";

/**
 * A space's Bookings tab: every booking its reader reaches there, and the free slots. The View
 * reads in its own body, so it runs again when a commit changes what it read. Booked here, a slot
 * is a walk-in, where the page is: the call is in the page's space.
 */
export default function bookings(_space: unknown, ctx: ViewContext) {
  return (
    <Salon
      title="Bookings"
      bookings={ctx.db.collection("booking").query<Listed[]>("list").value ?? []}
      free={ctx.db.collection("slot_taken").query<Free[]>("free").value ?? []}
      book={(slot) => ctx.call("booking.make", { slot })}
      cancel={(slot) => ctx.call("booking.cancel", { slot })}
    />
  );
}
