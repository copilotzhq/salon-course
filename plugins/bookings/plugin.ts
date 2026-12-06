import { people, type Plugin } from "pairz";

/** Who may call bookings' Actions and queries, unless one says otherwise: people. */
export default { defaults: { allow: people } } satisfies Partial<Plugin>;
