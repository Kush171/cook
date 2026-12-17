import { usePostgres } from "@/data/backend";
import type { StoredUser } from "@/data/store";

export async function updatePasswordHash(email: string, passwordHash: string): Promise<void> {
  if (usePostgres()) return (await import("./pg/users")).updatePasswordHash(email, passwordHash);
  return (await import("./users-json")).updatePasswordHash(email, passwordHash);
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  if (usePostgres()) return (await import("./pg/users")).findUserByEmail(email);
  return (await import("./users-json")).findUserByEmail(email);
}

export async function findUserById(id: number): Promise<StoredUser | null> {
  if (usePostgres()) return (await import("./pg/users")).findUserById(id);
  return (await import("./users-json")).findUserById(id);
}

export async function findUserByGoogleSub(sub: string): Promise<StoredUser | null> {
  if (usePostgres()) return (await import("./pg/users")).findUserByGoogleSub(sub);
  return (await import("./users-json")).findUserByGoogleSub(sub);
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string | null;
  googleSub: string | null;
  avatarUrl: string | null;
}): Promise<StoredUser | null> {
  if (usePostgres()) return (await import("./pg/users")).createUser(input);
  return (await import("./users-json")).createUser(input);
}

export async function findOrCreateGoogleUser(input: {
  email: string;
  name: string;
  avatarUrl: string | null;
  googleSub: string;
}): Promise<StoredUser | null> {
  if (usePostgres()) return (await import("./pg/users")).findOrCreateGoogleUser(input);
  return (await import("./users-json")).findOrCreateGoogleUser(input);
}
