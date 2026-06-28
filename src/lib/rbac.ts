import type { Role } from "@/db/schema";

/** Capabilities, ordered roughly by privilege. */
export type Capability =
  | "view" // dashboards + read-only reports
  | "export" // CSV export
  | "manage_themes" // create/edit themes, tag responses
  | "run_analysis" // trigger AI / rule analysis
  | "manage_surveys" // create/edit/publish surveys
  | "manage_users"; // user + role administration

const MATRIX: Record<Role, Capability[]> = {
  viewer: ["view"],
  analyst: ["view", "export", "manage_themes", "run_analysis"],
  admin: [
    "view",
    "export",
    "manage_themes",
    "run_analysis",
    "manage_surveys",
    "manage_users",
  ],
};

export function can(role: Role | undefined | null, cap: Capability): boolean {
  if (!role) return false;
  return MATRIX[role]?.includes(cap) ?? false;
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  analyst: "Analyst",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Full access — manage surveys, users, segments, and run AI analysis.",
  analyst: "Manage themes, tag responses, run analysis, and export data.",
  viewer: "Read-only access to dashboards and reports.",
};

export const ALL_ROLES: Role[] = ["admin", "analyst", "viewer"];

/** Throwing guard for use inside server actions. */
export class ForbiddenError extends Error {
  constructor(cap: Capability) {
    super(`You do not have permission to perform this action (${cap}).`);
    this.name = "ForbiddenError";
  }
}

export function assertCan(role: Role | undefined | null, cap: Capability) {
  if (!can(role, cap)) throw new ForbiddenError(cap);
}
