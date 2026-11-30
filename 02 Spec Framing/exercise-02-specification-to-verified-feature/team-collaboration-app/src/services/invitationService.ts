import type {
  AcceptInvitationInput,
  CreateInvitationInput,
  InvitationActionResult,
  InvitationErrorCode,
  InvitationRole,
  InvitationState,
  RevokeInvitationInput,
  TeamInvitation,
  TeamMember
} from "../types";

// Lifecycle rules for Team Invitations (INV-01..INV-07, learner decision D-1).
// This module deliberately has no runtime imports: the Node strip-types test runner cannot resolve
// extensionless specifiers and the protected tsconfig forbids ".ts" specifiers (design §2).

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isInvitationExpired(invitation: TeamInvitation, now: string): boolean {
  return Date.parse(now) >= Date.parse(invitation.expiresAt);
}

function reject(state: InvitationState, code: InvitationErrorCode): InvitationActionResult {
  return { ok: false, state, code };
}

function succeed(state: InvitationState, invitation: TeamInvitation): InvitationActionResult {
  return { ok: true, state, invitation };
}

function findInvitation(state: InvitationState, invitationId: string): TeamInvitation | undefined {
  return state.invitations.find((invitation) => invitation.id === invitationId);
}

function hasMemberEmail(members: readonly TeamMember[], normalizedEmail: string): boolean {
  return members.some((member) => normalizeEmail(member.email) === normalizedEmail);
}

function replaceInvitation(invitations: readonly TeamInvitation[], updated: TeamInvitation): TeamInvitation[] {
  return invitations.map((invitation) => (invitation.id === updated.id ? updated : invitation));
}

export function createInvitation(_state: InvitationState, _input: CreateInvitationInput): InvitationActionResult {
  throw new Error("Invitation lifecycle is not implemented");
}

export function acceptInvitation(state: InvitationState, input: AcceptInvitationInput): InvitationActionResult {
  const invitation = findInvitation(state, input.invitationId);
  if (!invitation) return reject(state, "INVITATION_NOT_FOUND");
  if (invitation.status !== "pending") return reject(state, "INVITATION_FINAL");
  if (isInvitationExpired(invitation, input.now)) return reject(state, "INVITATION_EXPIRED");

  const email = normalizeEmail(invitation.email);
  // D-1 (learner decision, flagged for product-owner confirmation): never create a duplicate membership.
  if (hasMemberEmail(state.members, email)) return reject(state, "MEMBER_EXISTS");
  if (state.members.some((member) => member.id === input.memberId)) return reject(state, "DUPLICATE_MEMBER_ID");

  const member: TeamMember = {
    id: input.memberId,
    name: email,
    email,
    role: invitation.role,
    status: "active",
    lastActiveDays: 0
  };
  const accepted: TeamInvitation = { ...invitation, status: "accepted" };

  return succeed(
    { ...state, members: [...state.members, member], invitations: replaceInvitation(state.invitations, accepted) },
    accepted
  );
}

export function revokeInvitation(_state: InvitationState, _input: RevokeInvitationInput): InvitationActionResult {
  throw new Error("Invitation lifecycle is not implemented");
}
