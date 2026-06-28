import { randomBytes, randomUUID } from "node:crypto";

/** Stable, URL-safe id with an optional human-readable prefix. */
export function newId(prefix?: string): string {
  const id = randomUUID();
  return prefix ? `${prefix}_${id}` : id;
}

/** Short token (e.g. for invites / public links). */
export function shortToken(bytes = 9): string {
  return randomBytes(bytes).toString("base64url");
}
