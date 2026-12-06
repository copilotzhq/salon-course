import { widget } from "pairz/web/widget";
import bookings from "#pairz/plugins/bookings/web.ts";

// The widget's page, in an assistant's sandbox: it draws the View a tool's answer names.
await widget({ plugins: [bookings], root: document.getElementById("app")! });
