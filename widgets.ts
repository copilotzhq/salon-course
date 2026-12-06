import { bundle } from "pairz/web/node";
import { widgetsOf } from "pairz/web/server";
import bookings from "#pairz/plugins/bookings/web.ts";

/** What an assistant draws under a tool's answer: widget.tsx, as one file, and the Views it draws. */
export const widgets = widgetsOf({
  code: () => bundle(new URL("./widget.tsx", import.meta.url), { split: false }),
  plugins: [bookings],
});
