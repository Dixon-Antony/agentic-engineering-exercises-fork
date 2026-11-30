import assert from "node:assert/strict";
import { test } from "node:test";

import { isInvitationExpired } from "../../src/services/invitationService.ts";
import { makeInvitation } from "./fixtures.ts";

const invitation = makeInvitation({ expiresAt: "2026-08-15T10:00:00.000Z" });

test("INV-04: expiry is reached when now equals expiresAt", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T10:00:00.000Z"), true);
});

test("INV-04: an invitation is not expired one millisecond earlier", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T09:59:59.999Z"), false);
});

test("INV-04: an invitation is expired after expiresAt", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-16T00:00:00.000Z"), true);
});

test("INV-04: offset timestamps are compared as instants", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T15:30:00.000+05:30"), true);
  assert.equal(isInvitationExpired(invitation, "2026-08-15T15:29:59.999+05:30"), false);
});
