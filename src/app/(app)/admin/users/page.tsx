import { requireCapability } from "@/lib/auth";
import { listUsers } from "@/lib/queries";
import { ROLE_DESCRIPTIONS, ALL_ROLES, ROLE_LABELS } from "@/lib/rbac";
import { Card, CardHeader } from "@/components/ui";
import { AddUserForm, RoleSelect } from "./user-forms";
import { formatDate } from "@/lib/utils";

export default async function UsersPage() {
  const admin = await requireCapability("manage_users");
  const users = listUsers(admin.orgId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users &amp; roles</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Manage who can access {admin.orgName}
          </p>
        </div>
        <AddUserForm />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-border)] bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--color-muted)]">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium">
                    {u.name}
                    {u.id === admin.id && (
                      <span className="ml-2 text-xs text-[var(--color-muted)]">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-[var(--color-muted)]">{u.email}</td>
                  <td className="px-5 py-3">
                    <RoleSelect id={u.id} role={u.role} disabled={u.id === admin.id} />
                  </td>
                  <td className="px-5 py-3 text-[var(--color-muted)]">
                    {formatDate(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Role permissions" />
        <ul className="divide-y divide-[var(--color-border)]">
          {ALL_ROLES.map((r) => (
            <li key={r} className="px-5 py-3">
              <p className="text-sm font-semibold">{ROLE_LABELS[r]}</p>
              <p className="text-sm text-[var(--color-muted)]">
                {ROLE_DESCRIPTIONS[r]}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
