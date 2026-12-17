import { mutate, read, store } from "@/data/store";
import type { StoredUser } from "@/data/store";

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string | null;
  googleSub: string | null;
  avatarUrl: string | null;
}): Promise<StoredUser | null> {
  return mutate((data) => {
    const normalized = input.email.trim().toLowerCase();
    if (data.users.some((user) => user.email === normalized)) return null;
    if (input.googleSub && data.users.some((user) => user.googleSub === input.googleSub)) return null;
    const id = store.nextId(data, "users");
    const user: StoredUser = {
      id,
      email: normalized,
      name: input.name.trim().slice(0, 60) || "Участник",
      passwordHash: input.passwordHash,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl ?? null,
      emailVerifiedAt: null,
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    return user;
  });
}

export async function findOrCreateGoogleUser(input: {
  email: string;
  name: string;
  avatarUrl: string | null;
  googleSub: string;
}): Promise<StoredUser | null> {
  return mutate((data) => {
    const normalized = input.email.trim().toLowerCase();
    const byEmail = data.users.find((user) => user.email === normalized);
    if (byEmail) {
      if (!byEmail.googleSub) byEmail.googleSub = input.googleSub;
      if (!byEmail.avatarUrl && input.avatarUrl) byEmail.avatarUrl = input.avatarUrl;
      if (input.name && byEmail.name === "Участник") byEmail.name = input.name.slice(0, 60);
      return byEmail;
    }
    const bySub = data.users.find((user) => user.googleSub === input.googleSub);
    if (bySub) return bySub;
    const id = store.nextId(data, "users");
    const user: StoredUser = {
      id,
      email: normalized,
      name: input.name.trim().slice(0, 60) || "Участник",
      passwordHash: null,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl ?? null,
      emailVerifiedAt: null,
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    return user;
  });
}

export async function updatePasswordHash(email: string, passwordHash: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  return mutate((data) => {
    const user = data.users.find((item) => item.email === normalized);
    if (user) user.passwordHash = passwordHash;
  });
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  return read((data) => data.users.find((user) => user.email === normalized) ?? null);
}

export async function findUserById(id: number): Promise<StoredUser | null> {
  return read((data) => data.users.find((user) => user.id === id) ?? null);
}

export async function findUserByGoogleSub(sub: string): Promise<StoredUser | null> {
  return read((data) => data.users.find((user) => user.googleSub === sub) ?? null);
}
