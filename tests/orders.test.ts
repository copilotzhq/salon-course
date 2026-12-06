import assert from "node:assert/strict";
import { test } from "node:test";
import { describe } from "pairz/describe";
import orders from "#pairz/plugins/orders/mod.ts";

test("orders describes itself without problems", async () => {
  assert.deepEqual((await describe(orders)).listing.problems, []);
});
