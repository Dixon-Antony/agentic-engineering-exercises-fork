import { useState } from "react";
import { TeamInvitations, type Feedback } from "./components/TeamInvitations";
import { members, workspacePolicy } from "./data/team";
import { acceptInvitation, createInvitation, revokeInvitation } from "./services/invitationService";
import { canManageInvitations, summarizeMemberAccess } from "./services/teamPolicy";
import type { InvitationActionResult, InvitationRole, InvitationState, TeamInvitation } from "./types";
import { nextId } from "./ui/demoIds";
import { messageFor } from "./ui/invitationMessages";

export default function App() {
  const [state, setState] = useState<InvitationState>(() =>
    structuredClone({ members, invitations: [], policy: workspacePolicy })
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // The only place state changes: a successful service result replaces it wholesale; a rejection leaves it untouched.
  function applyResult(result: InvitationActionResult, describe: (invitation: TeamInvitation) => string): boolean {
    if (result.ok && result.invitation) {
      setState(result.state);
      setFeedback({ kind: "success", text: describe(result.invitation) });
      return true;
    }
    setFeedback({ kind: "error", text: result.code ? messageFor(result.code) : "The action was rejected." });
    return false;
  }

  function handleCreate(actorId: string, email: string, role: InvitationRole): boolean {
    const invitationId = nextId("INV", state.invitations.map((invitation) => invitation.id));
    const result = createInvitation(state, { invitationId, actorId, email, role, now: new Date().toISOString() });
    return applyResult(result, (invitation) => `Invitation ${invitation.id} sent to ${invitation.email}.`);
  }

  function handleAccept(invitationId: string): void {
    const memberId = nextId("USR", state.members.map((member) => member.id));
    const result = acceptInvitation(state, { invitationId, memberId, now: new Date().toISOString() });
    applyResult(result, (invitation) => `${invitation.email} joined as ${invitation.role} (${memberId}).`);
  }

  function handleRevoke(invitationId: string, actorId: string): void {
    const result = revokeInvitation(state, { invitationId, actorId, now: new Date().toISOString() });
    applyResult(result, (invitation) => `Invitation ${invitation.id} revoked.`);
  }

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Workspace admin</p>
        <h1>Team collaboration console</h1>
        <p>Invite people below. Every invitation rule is enforced by the shared invitation service.</p>
      </section>

      <section className="member-grid">
        {state.members.map((member) => (
          <article className="member-card" key={member.id}>
            <div>
              <p className="eyebrow">{member.id}</p>
              <h2>{member.name}</h2>
            </div>
            <p>{summarizeMemberAccess(member)}</p>
            <dl>
              <div>
                <dt>Role</dt>
                <dd>{member.role}</dd>
              </div>
              <div>
                <dt>Can manage invites</dt>
                <dd>{canManageInvitations(member, state.policy) ? "yes" : "no"}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{member.status}</dd>
              </div>
            </dl>
          </article>
        ))}
      </section>

      <TeamInvitations
        state={state}
        feedback={feedback}
        onCreate={handleCreate}
        onAccept={handleAccept}
        onRevoke={handleRevoke}
      />
    </main>
  );
}
