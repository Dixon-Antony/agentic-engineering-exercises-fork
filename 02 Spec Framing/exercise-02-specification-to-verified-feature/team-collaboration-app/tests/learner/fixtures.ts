import assert from "node:assert/strict";

import { members, workspacePolicy } from "../../src/data/team.ts";
import type { InvitationActionResult, InvitationState, TeamInvitation } from "../../src/types.ts";

export const NOW = "2026-08-09T10:00:00.000Z";

export function makeInvitation(overrides: Partial<TeamInvitation> = {}): TeamInvitation {
  return {
    id: "INV-401",
    email: "new.person@example.test",
    role: "member",
    invitedBy: "USR-201",
    createdAt: "2026-08-08T10:00:00.000Z",
    expiresAt: "2026-08-15T10:00:00.000Z",
    status: "pending",
    ...overrides
  };
}

export function makeState(invitations: TeamInvitation[] = []): InvitationState {
  return structuredClone({ members, invitations, policy: workspacePolicy });
}

export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

export function expectRejected(result: InvitationActionResult, code: string, original: InvitationState): void {
  assert.equal(result.ok, false);
  assert.equal(result.code, code);
  assert.deepEqual(result.state, original, "a rejected action must return state unchanged by value");
}
