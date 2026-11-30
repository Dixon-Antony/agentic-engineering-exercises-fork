import assert from "node:assert/strict";
import { test } from "node:test";

import { messageFor } from "../../src/ui/invitationMessages.ts";

const CODES = [
  "UNAUTHORIZED",
  "INVALID_EMAIL",
  "INVALID_ROLE",
  "GUEST_DISABLED",
  "MEMBER_EXISTS",
  "INVITATION_PENDING",
  "DUPLICATE_INVITATION_ID",
  "INVITATION_NOT_FOUND",
  "INVITATION_EXPIRED",
  "INVITATION_FINAL",
  "DUPLICATE_MEMBER_ID"
] as const;

test("INV-08: every error code has a distinct, non-empty message", () => {
  const messages = CODES.map((code) => messageFor(code));
  for (const message of messages) assert.ok(typeof message === "string" && message.trim().length > 0);
  assert.equal(new Set(messages).size, CODES.length);
});

test("INV-08: the duplicate-membership message explains the rejection", () => {
  assert.equal(messageFor("MEMBER_EXISTS"), "That email already belongs to a team member.");
});
