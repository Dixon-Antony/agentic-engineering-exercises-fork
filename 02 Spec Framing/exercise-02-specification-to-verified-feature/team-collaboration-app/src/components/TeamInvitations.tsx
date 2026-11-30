import { useEffect, useState, type FormEvent } from "react";
import { isInvitationExpired } from "../services/invitationService";
import type { InvitationRole, InvitationState } from "../types";

export interface Feedback {
  kind: "success" | "error";
  text: string;
}

interface TeamInvitationsProps {
  state: InvitationState;
  feedback: Feedback | null;
  onCreate: (actorId: string, email: string, role: InvitationRole) => boolean;
  onAccept: (invitationId: string) => void;
  onRevoke: (invitationId: string, actorId: string) => void;
}

// How often the "expired" badge is re-evaluated while the page is idle (review R-07).
const EXPIRY_REFRESH_MS = 30_000;

function formatExpiry(iso: string): string {
  return new Date(iso).toLocaleString();
}

export function TeamInvitations({ state, feedback, onCreate, onAccept, onRevoke }: TeamInvitationsProps) {
  const [actorId, setActorId] = useState(state.members[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InvitationRole>("member");
  const [now, setNow] = useState(() => new Date().toISOString());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date().toISOString()), EXPIRY_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (onCreate(actorId, email, role)) setEmail("");
  }

  function memberName(memberId: string): string {
    return state.members.find((member) => member.id === memberId)?.name ?? memberId;
  }

  return (
    <section className="invitations" aria-labelledby="invitations-heading">
      <header className="invitations-header">
        <div>
          <p className="eyebrow">Invitation lifecycle</p>
          <h2 id="invitations-heading">Team Invitations</h2>
        </div>
        <p className="policy-note">
          Expiry {state.policy.defaultInviteExpiryDays} days · Guest invites{" "}
          {state.policy.allowGuestInvites ? "enabled" : "disabled"}
        </p>
      </header>

      <form className="invite-form" onSubmit={handleSubmit}>
        <label>
          Acting as
          <select value={actorId} onChange={(event) => setActorId(event.target.value)}>
            {state.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.role}, {member.status})
              </option>
            ))}
          </select>
        </label>
        <label>
          Email
          <input
            type="text"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.test"
            autoComplete="off"
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(event) => setRole(event.target.value as InvitationRole)}>
            <option value="member">member</option>
            <option value="guest">guest</option>
          </select>
        </label>
        <button type="submit">Send invitation</button>
      </form>

      <p role="status" aria-live="polite" className={feedback ? `feedback feedback-${feedback.kind}` : "feedback"}>
        {feedback?.text ?? ""}
      </p>

      {state.invitations.length === 0 ? (
        <p className="empty">No invitations yet.</p>
      ) : (
        <table className="invite-table">
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Status</th>
              <th scope="col">Expires</th>
              <th scope="col">Invited by</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.invitations.map((invitation) => {
              const pending = invitation.status === "pending";
              return (
                <tr key={invitation.id}>
                  <td>
                    {invitation.email}
                    <span className="invite-id">{invitation.id}</span>
                  </td>
                  <td>{invitation.role}</td>
                  <td>
                    <span className={`badge badge-${invitation.status}`}>{invitation.status}</span>
                  </td>
                  <td>
                    {formatExpiry(invitation.expiresAt)}
                    {pending && isInvitationExpired(invitation, now) ? (
                      <span className="badge badge-expired">expired</span>
                    ) : null}
                  </td>
                  <td>{memberName(invitation.invitedBy)}</td>
                  <td>
                    {pending ? (
                      <div className="invite-actions">
                        <button
                          type="button"
                          onClick={() => onAccept(invitation.id)}
                          aria-label={`Accept invitation for ${invitation.email}`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onRevoke(invitation.id, actorId)}
                          aria-label={`Revoke invitation for ${invitation.email}`}
                        >
                          Revoke
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
