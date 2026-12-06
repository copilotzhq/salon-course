import type { ViewContext } from "pairz";
import { ListGroup, Page, Text } from "pairz/web";
import type { Listed } from "../../collections/booking.ts";

/** The salon's page, for now: the bookings its reader reaches. Chapter 3 makes it the desk's. */
export default function salon(_: unknown, ctx: ViewContext) {
  const read = ctx.db.collection("booking").query<Listed[]>("list");
  const items = (read.value ?? []).map((b) => ({ key: b._id, label: b.label, description: b.for }));
  return (
    <Page title="The salon">
      {items.length ? <ListGroup label="Bookings" items={items} /> : <Text>No bookings yet.</Text>}
    </Page>
  );
}
