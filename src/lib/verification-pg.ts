import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { emailVerifications, users } from "@/db/schema";
import type { StoredEmailVerification } from "@/data/store";

export type VerificationPurpose = "verify" | "reset";

function toStored(row: typeof emailVerifications.$inferSelect): StoredEmailVerification {
  return {
    id: row.id,
    email: row.email,
    code: row.code,
    purpose: row.purpose === "reset" ? "reset" : "verify",
    attempts: row.attempts,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

export function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createVerification(
  email: string,
  code: string,
  ttlMs: number,
  purpose: VerificationPurpose = "verify",
): Promise<StoredEmailVerification> {
  const normalized = email.trim().toLowerCase();
  const expiresAt = new Date(Date.now() + ttlMs);
  // Удаляем предыдущие коды для этого email + purpose, чтобы не скапливались горы
  // истёкших кодов, и не было коллизий между целями.
  await db.delete(emailVerifications).where(eq(emailVerifications.email, normalized));
  const [row] = await db
    .insert(emailVerifications)
    .values({ email: normalized, code, purpose, attempts: 0, expiresAt })
    .returning();
  return toStored(row);
}

export async function findVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<StoredEmailVerification | null> {
  const normalized = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(emailVerifications)
    .where(and(eq(emailVerifications.email, normalized), eq(emailVerifications.purpose, purpose)))
    .limit(1);
  const row = rows[0];
  return row ? toStored(row) : null;
}

export async function incrementAttempts(email: string, purpose: VerificationPurpose = "verify"): Promise<number> {
  const normalized = email.trim().toLowerCase();
  const rows = await db.select().from(emailVerifications).where(eq(emailVerifications.email, normalized)).limit(1);
  const row = rows[0];
  if (!row || row.purpose !== purpose) return 0;
  const next = row.attempts + 1;
  await db
    .update(emailVerifications)
    .set({ attempts: next })
    .where(eq(emailVerifications.id, row.id));
  return next;
}

export async function consumeVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await db.delete(emailVerifications).where(eq(emailVerifications.email, normalized));
}

export async function markVerifiedByEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.email, normalized));
}

export async function deleteUserByEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  await db.delete(users).where(eq(users.email, normalized));
}

export async function getEmailVerifiedAtByEmail(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  const rows = await db.select({ emailVerifiedAt: users.emailVerifiedAt }).from(users).where(eq(users.email, normalized)).limit(1);
  const row = rows[0];
  return row?.emailVerifiedAt ? row.emailVerifiedAt.toISOString() : null;
}
