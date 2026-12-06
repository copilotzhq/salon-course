import type { ViewContext } from "pairz";

/** What a model reads after cancel_booking: what it cancelled, then the bookings left. */
export default (call: { output: string }, ctx: ViewContext) => {
  if (call.output.startsWith("Error:")) return call.output;
  const { label } = JSON.parse(call.output) as { label: string };
  return `Cancelled ${label}.\n\nBookings:\n${ctx.show("bookings", {})}`;
};
