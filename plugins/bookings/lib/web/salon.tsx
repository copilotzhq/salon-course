import { Button, Card, ListGroup, Stack, Text, toast } from "pairz/web";
import type { ReactNode } from "react";
import type { Listed } from "../../collections/booking.ts";
import type { Free } from "../../collections/slot_taken.ts";

/** What the salon shows: the bookings its reader reaches, and the free slots. */
type Props = {
  title: string;
  bookings: Listed[];
  free: Free[];
  book(slot: string): Promise<unknown>;
  cancel(slot: string): Promise<unknown>;
};

/** A press of a button: the Action, and its refusal's words in a toast. */
const press = (act: () => Promise<unknown>) => () =>
  void act().catch((error: Error) => toast(error.message, "destructive"));

/** The bookings and the free slots, each with its button. A component: it draws what it's given. */
export function Salon({ title, bookings, free, book, cancel }: Props): ReactNode {
  const booked = bookings.map((b) => ({
    key: b._id,
    label: b.label,
    description: `for ${b.for}`,
    end: (
      <Button size="sm" variant="ghost" onClick={press(() => cancel(b.slot))}>
        Cancel
      </Button>
    ),
  }));
  const open = free.map((s) => ({
    key: s.slot,
    label: s.label,
    end: (
      <Button size="sm" onClick={press(() => book(s.slot))}>
        Book
      </Button>
    ),
  }));
  return (
    <Stack gap="lg">
      <Card title={title} padding={booked.length ? "none" : "md"}>
        {booked.length ? <ListGroup flush items={booked} /> : <Text>No bookings yet.</Text>}
      </Card>
      <Card title="Free" padding={open.length ? "none" : "md"}>
        {open.length ? <ListGroup flush items={open} /> : <Text>Every slot is booked.</Text>}
      </Card>
    </Stack>
  );
}
