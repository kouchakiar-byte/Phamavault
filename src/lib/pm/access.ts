/**
 * Who may open a project. The database query is the first filter; every read and
 * write checks this function again so a stray id cannot return someone else's row.
 */

export type ProjectRole = "owner" | "editor" | "none";
export type ProjectAction = "read" | "write" | "delete" | "share";

export type Membership = { subscriptionId: string; plan: string; active: boolean };

export function projectAccess(
  viewerId: string,
  project: { ownerId: string; shareSub: string | null },
  memberships: readonly Membership[],
): ProjectRole {
  if (viewerId && viewerId === project.ownerId) return "owner";
  if (!viewerId || !project.shareSub) return "none";
  const shared = memberships.some((m) => m.active && m.plan === "team" && m.subscriptionId === project.shareSub);
  return shared ? "editor" : "none";
}

export function can(role: ProjectRole, action: ProjectAction): boolean {
  if (role === "none") return false;
  if (action === "delete" || action === "share") return role === "owner";
  return true;
}

/** Signed-in readers may save projects when the section is open, on a free day, or while the paywall is off. */
export function sectionMayWrite(kind: string): boolean {
  return kind === "free" || kind === "open" || kind === "trial";
}
