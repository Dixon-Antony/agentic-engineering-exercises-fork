import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptInvitation } from "../../src/services/invitationService.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

const accept = (invitationId: string, memberId: string, now = NOW) => ({ invitationId, memberId, now });

test("INV-05: repeating acceptance on the returned state never adds a second member", () => {
  const state = makeState([makeInvitation()]);
  const first = acceptInvitation(state, accept("INV-401", "USR-500"));
  assert.equal(first.ok, true);
  assert.equal(first.state.members.length, state.members.length + 1);

  const second = acceptInvitation(first.state, accept("INV-401", "USR-501"));
  expectRejected(second, "INVITATION_FINAL", structuredClone(first.state));
  assert.equal(second.state.members.length, state.members.length + 1);
});

test("INV-07: finalized and unknown invitations take precedence over expiry on accept", () => {
  for (const status of ["accepted", "revoked"] as const) {
    const state = makeState([makeInvitation({ status, expiresAt: "2026-08-01T00:00:00.000Z" })]);
    expectRejected(acceptInvitation(state, accept("INV-401", "USR-500")), "INVITATION_FINAL", structuredClone(state));
  }
  const state = makeState([makeInvitation({ expiresAt: "2026-08-01T00:00:00.000Z" })]);
  expectRejected(acceptInvitation(state, accept("INV-404", "USR-500")), "INVITATION_NOT_FOUND", structuredClone(state));
});

test("INV-04: acceptance succeeds one millisecond before expiry", () => {
  const state = makeState([makeInvitation()]);
  assert.equal(acceptInvitation(state, accept("INV-401", "USR-500", "2026-08-15T09:59:59.999Z")).ok, true);
});

test("INV-04: expiry compares instants, not strings, when now carries an offset", () => {
  const before = makeState([makeInvitation()]);
  assert.equal(acceptInvitation(before, accept("INV-401", "USR-500", "2026-08-15T15:29:59.999+05:30")).ok, true);

  const atExpiry = makeState([makeInvitation()]);
  expectRejected(
    acceptInvitation(atExpiry, accept("INV-401", "USR-500", "2026-08-15T15:30:00.000+05:30")),
    "INVITATION_EXPIRED",
    structuredClone(atExpiry)
  );
});

test("INV-07: successful acceptance on deeply frozen input builds new arrays and leaves input unchanged", () => {
  const state = makeState([makeInvitation()]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = acceptInvitation(state, accept("INV-401", "USR-500"));

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.members, state.members);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(state.invitations[0].status, "pending");
  assert.equal(result.state.invitations[0].status, "accepted");
  assert.deepEqual(result.invitation, result.state.invitations[0]);
});
