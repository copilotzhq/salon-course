import assert from "node:assert/strict";
import { test } from "node:test";
import { describe } from "pairz/describe";
import bookings from "#pairz/plugins/bookings/mod.ts";
import site from "#pairz/plugins/site/mod.ts";

// Each of the app's own plugins, as a tool reads it: no schema that names no fields, no route
// outside its name, no setting outside its contract.
for (const plugin of [bookings, site]) {
  test(`${plugin.name} describes itself without problems`, async () => {
    assert.deepEqual((await describe(plugin)).listing.problems, []);
  });
}
