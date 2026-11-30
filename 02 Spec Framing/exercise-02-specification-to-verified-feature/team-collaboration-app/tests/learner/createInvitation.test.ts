import assert from "node:assert/strict";
import { test } from "node:test";

import { createInvitation } from "../../src/services/invitationService.ts";
import { canManageInvitations } from "../../src/services/teamPolicy.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

function input(overrides: Record<string, unknown> = {}) {
  return {
    invitationId: "INV-500",
    actorId: "USR-201",
    email: "new.person@example.test",
    role: "member" as const,
    now: NOW,
    ...overrides
  };
}

test("INV-03: clearly invalid email shapes are rejected without mutation", () => {
  for (const email of ["a b@x.io", "@x.io", "a@", "a@nodot", "a@b@c.io"]) {
    const state = makeState();
    expectRejected(createInvitation(state, input({ email })), "INVALID_EMAIL", structuredClone(state));
  }
});

test("INV-03: padded mixed-case input is accepted and stored normalized", () => {
  const result = createInvitation(makeState(), input({ email: "\t Mixed.Case@Example.IO  " }));
  assert.equal(result.ok, true);
  assert.equal(result.invitation?.email, "mixed.case@example.io");
  assert.equal(result.invitation?.createdAt, NOW);
  assert.equal(result.invitation?.invitedBy, "USR-201");
});

test("INV-03: a suspended member's email still counts as an existing member", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ email: "OWEN@example.test" })), "MEMBER_EXISTS", structuredClone(state));
});

test("INV-01/INV-07: an unknown actor is unauthorized", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ actorId: "USR-999" })), "UNAUTHORIZED", structuredClone(state));
});

test("INV-07: authorization is checked before email validation", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ actorId: "USR-244", email: "bad" })), "UNAUTHORIZED", structuredClone(state));
});

test("INV-01: service authorization agrees with teamPolicy.canManageInvitations for every fixture member", () => {
  for (const inviteRoles of [["owner", "admin"], ["admin"]] as const) {
    const state = makeState();
    state.policy.inviteRoles = [...inviteRoles];
    for (const member of state.members) {
      const result = createInvitation(state, input({ actorId: member.id, email: `parity-${member.id}@example.test` }));
      const expected = canManageInvitations(member, state.policy);
      assert.equal(result.ok, expected, `${member.id} with inviteRoles ${inviteRoles.join(",")}`);
      if (!expected) assert.equal(result.code, "UNAUTHORIZED");
    }
  }
});

test("INV-07: successful creation on deeply frozen input returns a new invitations array", () => {
  const state = makeState([makeInvitation({ id: "INV-401", email: "other@example.test" })]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = createInvitation(state, input());

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(result.state.invitations.length, 2);
  assert.deepEqual(result.state.invitations[0], original.invitations[0]);
});

test("INV-03 (review R-01): a mixed-case, padded stored member email still blocks a new invitation", () => {
  const state = makeState();
  state.members = state.members.map((member) =>
    member.id === "USR-244" ? { ...member, email: "  Iris@Example.Test " } : member
  );
  expectRejected(createInvitation(state, input({ email: "iris@example.test" })), "MEMBER_EXISTS", structuredClone(state));
});

test("INV-01 (review R-05): a suspended owner or admin is unauthorized even though their role is in inviteRoles", () => {
  for (const actorId of ["USR-201", "USR-228"]) {
    const state = makeState();
    state.members = state.members.map((member) => (member.id === actorId ? { ...member, status: "suspended" as const } : member));
    const actor = state.members.find((member) => member.id === actorId);
    assert.ok(actor && state.policy.inviteRoles.includes(actor.role), "precondition: the role itself is allowed");
    assert.equal(canManageInvitations(actor, state.policy), false);
    expectRejected(createInvitation(state, input({ actorId })), "UNAUTHORIZED", structuredClone(state));
  }
});
