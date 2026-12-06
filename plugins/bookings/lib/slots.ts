import type { SlotsSettings } from "../contract.ts";

/** The salon's week, as the app sets it: the `slots` resource. */
export const slotsOf = (ctx: { resources: Record<string, unknown> }): SlotsSettings =>
  (ctx.resources.slots ?? {}) as SlotsSettings;
