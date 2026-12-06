import type { ViewContext } from "pairz";

/** What a model reads after my_bookings: the bookings its person reaches. */
export default (call: { output: string }, ctx: ViewContext) =>
  call.output.startsWith("Error:") ? call.output : ctx.show("bookings", {});
