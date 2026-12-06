import assert from "node:assert/strict";
import { test } from "node:test";
import { boundaries } from "pairz/testing";
import { plugins } from "../app.ts";

test("each plugin imports another only through its contract, and requires it", () => {
  assert.deepEqual(
    boundaries({ root: new URL("../plugins/", import.meta.url), plugins: plugins() }),
    [],
  );
});
