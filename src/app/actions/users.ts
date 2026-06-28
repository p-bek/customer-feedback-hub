"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type Role } from "@/db/schema";
import { newId } from "@/lib/ids";
import { hashPassword } from "@/lib/password";
import { requireCapability } from "@/lib/auth";
import { ALL_ROLES } from "@/lib/rbac";

export type UserState = { error?: string; ok?: boolean };

export async function updateUserRole(formData: FormData) {
  const admin = await requireCapability("manage_users");
  const id = String(formData.get("id") ?? "");
  const roleRaw = String(formData.get("role") ?? "");
  const role = ALL_ROLES.includes(roleRaw as Role) ? (roleRaw as Role) : null;
  if (!id || !role) return;
  if (id === admin.id) return; // can't change own role
  db.update(users)
    .set({ role })
    .where(and(eq(users.id, id), eq(users.orgId, admin.orgId)))
    .run();
  revalidatePath("/admin/users");
}

export async function createUser(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const admin = await requireCapability("manage_users");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleRaw = String(formData.get("role") ?? "viewer");
  const role = ALL_ROLES.includes(roleRaw as Role) ? (roleRaw as Role) : "viewer";

  if (!name || !email || !password)
    return { error: "Name, email, and password are required." };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };

  const exists = db.select().from(users).where(eq(users.email, email)).get();
  if (exists) return { error: "A user with that email already exists." };

  db.insert(users)
    .values({
      id: newId("usr"),
      orgId: admin.orgId,
      name,
      email,
      passwordHash: hashPassword(password),
      role,
    })
    .run();
  revalidatePath("/admin/users");
  return { ok: true };
}
