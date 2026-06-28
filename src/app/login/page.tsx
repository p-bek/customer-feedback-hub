import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-brand)] text-lg font-bold text-white">
            CF
          </div>
          <h1 className="text-2xl font-bold">Customer Feedback Hub</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Sign in to your workspace
          </p>
        </div>

        <LoginForm />

        <div className="mt-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm">
          <p className="font-medium text-[var(--color-foreground)]">
            Demo accounts
          </p>
          <ul className="mt-2 space-y-1 text-[var(--color-muted)]">
            <li>
              <code>admin@acme.test</code> — full access
            </li>
            <li>
              <code>analyst@acme.test</code> — themes &amp; analysis
            </li>
            <li>
              <code>viewer@acme.test</code> — read only
            </li>
          </ul>
          <p className="mt-2 text-[var(--color-muted)]">
            Password for all: <code>password123</code>
          </p>
        </div>
      </div>
    </div>
  );
}
