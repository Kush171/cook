import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { StoredUser } from "@/data/store";

const toStored = (row: typeof users.$inferSelect): StoredUser => ({
  id: row.id,
  email: row.email,
  name: row.name,
  passwordHash: row.passwordHash,
  googleSub: row.googleSub,
  avatarUrl: row.avatarUrl,
  emailVerifiedAt: row.emailVerifiedAt ? row.emailVerifiedAt.toISOString() : null,
  createdAt: row.createdAt.toISOString(),
});

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string | null;
  googleSub: string | null;
  avatarUrl: string | null;
}): Promise<StoredUser | null> {
  const normalized = input.email.trim().toLowerCase();
  const existing = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  if (existing.length > 0) return null;
  if (input.googleSub) {
    const bySub = await db.select().from(users).where(eq(users.googleSub, input.googleSub)).limit(1);
    if (bySub.length > 0) return null;
  }
  const [row] = await db
    .insert(users)
    .values({
      name: input.name.trim().slice(0, 60) || "Участник",
      email: normalized,
      passwordHash: input.passwordHash,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl ?? null,
    })
    .returning();
  return row ? toStored(row) : null;
}

export async function findOrCreateGoogleUser(input: {
  email: string;
  name: string;
  avatarUrl: string | null;
  googleSub: string;
}): Promise<StoredUser | null> {
  const normalized = input.email.trim().toLowerCase();
  const [byEmail] = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  if (byEmail) {
    if (!byEmail.googleSub) byEmail.googleSub = input.googleSub;
    if (!byEmail.avatarUrl && input.avatarUrl) byEmail.avatarUrl = input.avatarUrl;
    if (input.name && byEmail.name === "Участник") byEmail.name = input.name.slice(0, 60);
    const [updated] = await db
      .update(users)
      .set({
        googleSub: byEmail.googleSub ?? null,
        avatarUrl: byEmail.avatarUrl ?? null,
        name: byEmail.name ?? "Участник",
      })
      .where(eq(users.id, byEmail.id))
      .returning();
    return updated ? toStored(updated) : toStored(byEmail);
  }
  const [bySub] = await db.select().from(users).where(eq(users.googleSub, input.googleSub)).limit(1);
  if (bySub) return toStored(bySub);
  const [row] = await db
    .insert(users)
    .values({
      email: normalized,
      name: input.name.trim().slice(0, 60) || "Участник",
      passwordHash: null,
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl ?? null,
    })
    .returning();
  return row ? toStored(row) : null;
}

export async function updatePasswordHash(email: string, passwordHash: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await db.update(users).set({ passwordHash }).where(eq(users.email, normalized));
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  const rows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  return rows[0] ? toStored(rows[0]) : null;
}

export async function findUserById(id: number): Promise<StoredUser | null> {
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ? toStored(rows[0]) : null;
}

export async function findUserByGoogleSub(sub: string): Promise<StoredUser | null> {
  const rows = await db.select().from(users).where(eq(users.googleSub, sub)).limit(1);
  return rows[0] ? toStored(rows[0]) : null;
}
