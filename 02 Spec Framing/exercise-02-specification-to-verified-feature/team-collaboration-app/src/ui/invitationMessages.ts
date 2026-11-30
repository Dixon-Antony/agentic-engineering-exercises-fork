import type { InvitationErrorCode } from "../types";

const MESSAGES: Record<InvitationErrorCode, string> = {
  UNAUTHORIZED: "This actor is not allowed to manage invitations.",
  INVALID_EMAIL: "Enter a valid email address (one @, a domain with a dot, no spaces).",
  INVALID_ROLE: "Invitations can only grant the member or guest role.",
  GUEST_DISABLED: "Guest invitations are disabled by workspace policy.",
  MEMBER_EXISTS: "That email already belongs to a team member.",
  INVITATION_PENDING: "An unexpired invitation is already pending for that email.",
  DUPLICATE_INVITATION_ID: "That invitation ID is already in use.",
  INVITATION_NOT_FOUND: "That invitation no longer exists.",
  INVITATION_EXPIRED: "That invitation has expired.",
  INVITATION_FINAL: "That invitation has already been accepted or revoked.",
  DUPLICATE_MEMBER_ID: "That member ID is already in use."
};

export function messageFor(code: InvitationErrorCode): string {
  return MESSAGES[code];
}
