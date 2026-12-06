import type { ViewContext } from "pairz";
import type { Booking } from "../collections/booking.ts";

/** The bookings, as text: what a script, a test or a model reads. */
export default function bookings(_: unknown, ctx: ViewContext) {
  const read = ctx.db.collection("booking").query<(Booking & { _id: string })[]>("list");
  const listed = read.value ?? [];
  return listed.length ? listed.map((b) => `${b.label} (${b.slot})`).join("\n") : "No bookings.";
}
