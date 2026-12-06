/**
 * The rule, at the data: a booking lives in a space (its `in`) and is part of the chat it was
 * booked in (its `thread`). Whoever reaches the chat reaches the booking: its customer, and the
 * space's members.
 */
export default { booking: { part: "thread" } };
