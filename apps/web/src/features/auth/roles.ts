import type { User } from "./session";

/** For navigation only. The backend enforces the actual permissions. */
export function canOpenStudio(user: User): boolean {
  return user.role === "expert" || user.role === "admin";
}

export function canManageCity(user: User): boolean {
  return user.role === "admin";
}
