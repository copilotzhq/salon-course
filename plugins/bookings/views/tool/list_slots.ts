import type { ViewContext } from "pairz";

/** What a model reads after list_slots: the free slots. A failure passes its words on. */
export default (call: { output: string }, ctx: ViewContext) =>
  call.output.startsWith("Error:") ? call.output : ctx.show("slots", {});
