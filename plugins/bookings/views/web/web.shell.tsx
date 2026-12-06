import type { ViewContext } from "pairz";
import { ListGroup, Page, Text } from "pairz/web";
import type { Booking } from "../../collections/booking.ts";

/** The salon's page, for now: its bookings, as they are. Chapter 3 makes it the desk's. */
export default function salon(_: unknown, ctx: ViewContext) {
  const read = ctx.db.collection("booking").query<(Booking & { _id: string })[]>("list");
  const items = (read.value ?? []).map((b) => ({ key: b._id, label: b.label }));
  return (
    <Page title="The salon">
      {items.length ? <ListGroup label="Bookings" items={items} /> : <Text>No bookings yet.</Text>}
    </Page>
  );
}
