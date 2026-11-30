import assert from "node:assert/strict";
import { test } from "node:test";

import { members } from "../../src/data/team.ts";
import { nextId } from "../../src/ui/demoIds.ts";

test("INV-08: the first demo ID starts at 501", () => {
  assert.equal(nextId("INV", []), "INV-501");
});

test("INV-08: the next ID is one past the highest numeric suffix for the prefix", () => {
  assert.equal(nextId("INV", ["INV-501", "INV-509", "X"]), "INV-510");
  assert.equal(nextId("INV", ["INV-1200"]), "INV-1201");
});

test("INV-08: IDs with other prefixes or non-numeric suffixes are ignored", () => {
  assert.equal(nextId("INV", ["USR-899", "INV-abc", "XINV-700"]), "INV-501");
});

test("INV-08: demo member IDs never collide with the fixture members", () => {
  const id = nextId("USR", members.map((member) => member.id));
  assert.equal(id, "USR-501");
  assert.ok(!members.some((member) => member.id === id));
});
