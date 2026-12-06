import type { ViewContext } from "pairz";
import type { Free } from "../collections/slot_taken.ts";

/** The free slots, as text: the same for everyone, and nobody learns whose the others are. */
export default function slots(_: unknown, ctx: ViewContext) {
  const free = ctx.db.collection("slot_taken").query<Free[]>("free").value ?? [];
  if (!free.length) return "Every slot is booked.";
  return `Free: ${free.map((s) => `${s.label} (${s.slot})`).join(", ")}.`;
}
