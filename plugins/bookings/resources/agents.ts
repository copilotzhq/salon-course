import type { Agent } from "pairz/plugins/agents";

/** The salon's agent. It books for whoever it talks with, as them. The app sets its model. */
export default {
  concierge: {
    // New spaces start with it: the desk's chats are answered by it.
    default: true,
    instructions: "You book the salon's slots: list the free ones first, book only what's asked.",
    model: "concierge",
    tools: ["list_slots", "my_bookings", "cancel_booking", "book"],
  },
} satisfies Record<string, Agent>;
