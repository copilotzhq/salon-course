import type { ViewContext } from "pairz";

/** What a model reads after book: what it booked, then the bookings its person now reaches. */
export default (call: { output: string }, ctx: ViewContext) => {
  if (call.output.startsWith("Error:")) return call.output;
  const { label } = JSON.parse(call.output) as { label: string };
  return `Booked ${label}.\n\nBookings:\n${ctx.show("bookings", {})}`;
};
