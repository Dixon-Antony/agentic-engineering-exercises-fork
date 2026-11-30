import assert from "node:assert/strict";
import { test } from "node:test";

import { revokeInvitation } from "../../src/services/invitationService.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

const revoke = (invitationId: string, actorId: string, now = NOW) => ({ invitationId, actorId, now });

test("INV-07: authorization precedes not-found on revoke", () => {
  const state = makeState([makeInvitation()]);
  expectRejected(revokeInvitation(state, revoke("INV-404", "USR-244")), "UNAUTHORIZED", structuredClone(state));
  expectRejected(revokeInvitation(state, revoke("INV-401", "USR-999")), "UNAUTHORIZED", structuredClone(state));
});

test("INV-07: finalized and unknown invitations take precedence over expiry on revoke", () => {
  for (const status of ["accepted", "revoked"] as const) {
    const state = makeState([makeInvitation({ status, expiresAt: "2026-08-01T00:00:00.000Z" })]);
    expectRejected(revokeInvitation(state, revoke("INV-401", "USR-201")), "INVITATION_FINAL", structuredClone(state));
  }
  const state = makeState([makeInvitation({ expiresAt: "2026-08-01T00:00:00.000Z" })]);
  expectRejected(revokeInvitation(state, revoke("INV-404", "USR-201")), "INVITATION_NOT_FOUND", structuredClone(state));
});

test("INV-04: revocation succeeds one millisecond before expiry and fails at the offset-equivalent instant", () => {
  const before = makeState([makeInvitation()]);
  assert.equal(revokeInvitation(before, revoke("INV-401", "USR-228", "2026-08-15T09:59:59.999Z")).ok, true);

  const atExpiry = makeState([makeInvitation()]);
  expectRejected(
    revokeInvitation(atExpiry, revoke("INV-401", "USR-228", "2026-08-15T15:30:00.000+05:30")),
    "INVITATION_EXPIRED",
    structuredClone(atExpiry)
  );
});

test("INV-06/INV-07: successful revocation on deeply frozen input builds a new invitations array", () => {
  const state = makeState([makeInvitation(), makeInvitation({ id: "INV-402", email: "second@example.test" })]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = revokeInvitation(state, revoke("INV-401", "USR-201"));

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(result.state.invitations[0].status, "revoked");
  assert.equal(result.state.invitations[1], state.invitations[1], "untouched invitations are shared, not copied");
  assert.equal(result.state.members, state.members);
});

test("INV-01 (review R-05): a suspended owner cannot revoke even though owner is in inviteRoles", () => {
  const state = makeState([makeInvitation()]);
  state.members = state.members.map((member) => (member.id === "USR-201" ? { ...member, status: "suspended" as const } : member));
  expectRejected(revokeInvitation(state, revoke("INV-401", "USR-201")), "UNAUTHORIZED", structuredClone(state));
});
