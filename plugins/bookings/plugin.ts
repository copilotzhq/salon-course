import { byCollection, failure, peopleOrContacts, type Plugin } from "pairz";

export default {
  // A booking is part of a chat, in a space: chat's and spaces' plugins come first.
  requires: ["chat", "spaces"],
  // Who may call bookings' Actions and queries: people and contacts, and agents working for them.
  defaults: { allow: peopleOrContacts },
  // What `shared` can't say: bookings change only through their Actions, never from outside.
  guard: byCollection({
    booking: (_actor, { access, direct }) => {
      if (direct && access === "write") {
        throw failure("forbidden", "Bookings change through their Actions.", { public: true });
      }
      return undefined;
    },
  }),
} satisfies Partial<Plugin>;
