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

export function isInvitationExpired(invitation: TeamInvitation, now: string): boolean {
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

const DAY_MS = 86_400_000;
const INVITATION_ROLES: readonly InvitationRole[] = ["member", "guest"];

function isValidEmail(normalized: string): boolean {
  if (/\s/.test(normalized)) return false;
  const parts = normalized.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return local.length > 0 && domain.length > 0 && domain.includes(".");
}

// Mirrors canManageInvitations in ./teamPolicy (INV-01). It is duplicated because this module cannot have
// runtime imports (design §2); tests/learner/createInvitation.test.ts asserts the two stay in agreement.
function isAuthorizedActor(state: InvitationState, actorId: string): boolean {
  const actor = state.members.find((member) => member.id === actorId);
  return actor !== undefined && actor.status === "active" && state.policy.inviteRoles.includes(actor.role);
}

function addDays(nowIso: string, days: number): string {
  return new Date(Date.parse(nowIso) + days * DAY_MS).toISOString();
}

export function createInvitation(state: InvitationState, input: CreateInvitationInput): InvitationActionResult {
  if (!isAuthorizedActor(state, input.actorId)) return reject(state, "UNAUTHORIZED");
  if (!INVITATION_ROLES.includes(input.role)) return reject(state, "INVALID_ROLE");
  if (input.role === "guest" && !state.policy.allowGuestInvites) return reject(state, "GUEST_DISABLED");

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) return reject(state, "INVALID_EMAIL");
  if (findInvitation(state, input.invitationId)) return reject(state, "DUPLICATE_INVITATION_ID");
  if (hasMemberEmail(state.members, email)) return reject(state, "MEMBER_EXISTS");

  const pendingForEmail = state.invitations.some(
    (invitation) =>
      invitation.status === "pending" &&
      normalizeEmail(invitation.email) === email &&
      !isInvitationExpired(invitation, input.now)
  );
  if (pendingForEmail) return reject(state, "INVITATION_PENDING");

  const invitation: TeamInvitation = {
    id: input.invitationId,
    email,
    role: input.role,
    invitedBy: input.actorId,
    createdAt: input.now,
    expiresAt: addDays(input.now, state.policy.defaultInviteExpiryDays),
    status: "pending"
  };

  return succeed({ ...state, invitations: [...state.invitations, invitation] }, invitation);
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

export function revokeInvitation(state: InvitationState, input: RevokeInvitationInput): InvitationActionResult {
  if (!isAuthorizedActor(state, input.actorId)) return reject(state, "UNAUTHORIZED");

  const invitation = findInvitation(state, input.invitationId);
  if (!invitation) return reject(state, "INVITATION_NOT_FOUND");
  if (invitation.status !== "pending") return reject(state, "INVITATION_FINAL");
  if (isInvitationExpired(invitation, input.now)) return reject(state, "INVITATION_EXPIRED");

  const revoked: TeamInvitation = { ...invitation, status: "revoked" };
  return succeed({ ...state, invitations: replaceInvitation(state.invitations, revoked) }, revoked);
}
