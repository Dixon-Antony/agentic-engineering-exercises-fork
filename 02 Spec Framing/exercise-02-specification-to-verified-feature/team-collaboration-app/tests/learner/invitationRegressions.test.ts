import assert from "node:assert/strict";
import { test } from "node:test";

import { members, workspacePolicy } from "../../src/data/team.ts";
import { acceptInvitation } from "../../src/services/invitationService.ts";
import type { InvitationState, TeamInvitation } from "../../src/types.ts";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

test("D-1: accepting an invitation whose email already belongs to a member is rejected without mutation", () => {
  const invitation: TeamInvitation = {
    id: "INV-450",
    email: " IRIS@Example.Test ",
    role: "member",
    invitedBy: "USR-201",
    createdAt: "2026-08-08T10:00:00.000Z",
    expiresAt: "2026-08-15T10:00:00.000Z",
    status: "pending"
  };
  const state: InvitationState = structuredClone({ members, invitations: [invitation], policy: workspacePolicy });
  const original = structuredClone(state);
  deepFreeze(state);

  const result = acceptInvitation(state, { invitationId: "INV-450", memberId: "USR-600", now: "2026-08-09T10:00:00.000Z" });

  assert.equal(result.ok, false);
  assert.equal(result.code, "MEMBER_EXISTS");
  assert.deepEqual(result.state, original, "a rejected acceptance must return state unchanged by value");
  assert.deepEqual(state, original, "the input state must be unchanged");
  assert.equal(
    result.state.members.filter((member) => member.email.toLowerCase() === "iris@example.test").length,
    1,
    "no duplicate membership for iris@example.test"
  );
});
