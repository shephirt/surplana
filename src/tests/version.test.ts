import { test } from "node:test";
import assert from "node:assert/strict";
import { isNewerVersion, parseVersion } from "../lib/version.ts";

test("parseVersion accepts v-prefix and rejects junk", () => {
  assert.deepEqual(parseVersion("v1.2.3"), [1, 2, 3]);
  assert.deepEqual(parseVersion("0.10.0-beta.1"), [0, 10, 0]);
  assert.equal(parseVersion("dev"), null);
});

test("isNewerVersion compares numerically, not as strings", () => {
  assert.equal(isNewerVersion("v0.10.0", "0.9.9"), true);
  assert.equal(isNewerVersion("1.0.0", "0.99.99"), true);
  assert.equal(isNewerVersion("v1.0.0", "1.0.0"), false);
  assert.equal(isNewerVersion("0.9.0", "0.10.0"), false);
  assert.equal(isNewerVersion("v2.0.0", "dev"), false);
  assert.equal(isNewerVersion("garbage", "1.0.0"), false);
});
