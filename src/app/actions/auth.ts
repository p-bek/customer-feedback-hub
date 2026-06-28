"use server";

import { redirect } from "next/navigation";
import {
  authenticate,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  const userId = authenticate(email, password);
  if (!userId) {
    return { error: "Invalid email or password." };
  }
  await setSessionCookie(userId);
  redirect("/");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
