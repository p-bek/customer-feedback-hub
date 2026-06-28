import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ROLE_LABELS } from "@/lib/rbac";
import { Sidebar, type NavItem } from "@/components/Sidebar";
import { logoutAction } from "@/app/actions/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const items: NavItem[] = [
    { href: "/", label: "Dashboard", icon: "▣" },
    { href: "/responses", label: "Responses", icon: "✉" },
    { href: "/surveys", label: "Surveys", icon: "▤" },
    { href: "/themes", label: "Themes", icon: "#" },
  ];
  if (can(user.role, "manage_users")) {
    items.push({ href: "/admin/users", label: "Users", icon: "◷" });
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] md:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand)] text-sm font-bold text-white">
            CF
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Feedback Hub</p>
            <p className="text-xs text-[var(--color-muted)]">{user.orgName}</p>
          </div>
        </div>
        <Sidebar items={items} />
        <div className="mt-auto border-t border-[var(--color-border)] p-3">
          <div className="rounded-lg px-3 py-2">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-[var(--color-muted)]">
              {user.email}
            </p>
            <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-3 md:hidden">
          <span className="font-semibold">Feedback Hub</span>
          <form action={logoutAction}>
            <button className="text-sm text-slate-600">Sign out</button>
          </form>
        </header>
        <main className="flex-1 px-6 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
