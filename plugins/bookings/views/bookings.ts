import type { ViewContext } from "pairz";
import type { Listed } from "../collections/booking.ts";

/** The bookings the viewer reaches, as text: what a script, a test or a model reads. */
export default function bookings(_: unknown, ctx: ViewContext) {
  const listed = ctx.db.collection("booking").query<Listed[]>("list").value ?? [];
  if (!listed.length) return "No bookings.";
  return listed.map((b) => `${b.label} (${b.slot}), for ${b.for}`).join("\n");
}
