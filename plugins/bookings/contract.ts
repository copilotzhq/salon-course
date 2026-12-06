/** What other plugins and the app may import from bookings: the shapes of its settings. */

/** The salon's week (the `slots` resource): each slot's id, and how it reads. The app sets it. */
export type SlotsSettings = Record<string, string>;
