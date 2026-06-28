"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { themes } from "@/db/schema";
import { newId } from "@/lib/ids";
import { requireCapability } from "@/lib/auth";

export type ThemeState = { error?: string; ok?: boolean };

export async function createTheme(
  _prev: ThemeState,
  formData: FormData,
): Promise<ThemeState> {
  const user = await requireCapability("manage_themes");
  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");
  const keywords = String(formData.get("keywords") ?? "").trim() || null;
  if (!name) return { error: "Theme name is required." };

  const exists = db
    .select({ id: themes.id })
    .from(themes)
    .where(and(eq(themes.orgId, user.orgId), eq(themes.name, name)))
    .get();
  if (exists) return { error: "A theme with that name already exists." };

  db.insert(themes)
    .values({ id: newId("thm"), orgId: user.orgId, name, color, keywords })
    .run();
  revalidatePath("/themes");
  return { ok: true };
}

export async function updateTheme(formData: FormData) {
  const user = await requireCapability("manage_themes");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "#6366f1");
  const keywords = String(formData.get("keywords") ?? "").trim() || null;
  if (!id || !name) return;
  db.update(themes)
    .set({ name, color, keywords })
    .where(and(eq(themes.id, id), eq(themes.orgId, user.orgId)))
    .run();
  revalidatePath("/themes");
}

export async function deleteTheme(formData: FormData) {
  const user = await requireCapability("manage_themes");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  db.delete(themes)
    .where(and(eq(themes.id, id), eq(themes.orgId, user.orgId)))
    .run();
  revalidatePath("/themes");
}
