import { usePostgres } from "@/data/backend";

export type VerificationPurpose = "verify" | "reset";
import type { StoredEmailVerification } from "@/data/store";

/**
 * Единая точка доступа к кодам подтверждения email.
 * Postgres в проде (Neon), локальный JSON — для предпросмотра.
 */

export function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createVerification(email: string, code: string, ttlMs: number, purpose: VerificationPurpose = "verify"): Promise<StoredEmailVerification> {
  if (usePostgres()) return (await import("./verification-pg")).createVerification(email, code, ttlMs, purpose);
  return (await import("./verification-json")).createVerification(email, code, ttlMs, purpose);
}

export async function findVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<StoredEmailVerification | null> {
  if (usePostgres()) return (await import("./verification-pg")).findVerification(email, purpose);
  return (await import("./verification-json")).findVerification(email, purpose);
}

export async function incrementAttempts(email: string, purpose: VerificationPurpose = "verify"): Promise<number> {
  if (usePostgres()) return (await import("./verification-pg")).incrementAttempts(email, purpose);
  return (await import("./verification-json")).incrementAttempts(email, purpose);
}

export async function consumeVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<void> {
  if (usePostgres()) return (await import("./verification-pg")).consumeVerification(email, purpose);
  return (await import("./verification-json")).consumeVerification(email, purpose);
}

export async function markVerifiedByEmail(email: string): Promise<void> {
  if (usePostgres()) return (await import("./verification-pg")).markVerifiedByEmail(email);
  return (await import("./verification-json")).markVerifiedByEmail(email);
}

export async function deleteUserByEmail(email: string): Promise<void> {
  if (usePostgres()) return (await import("./verification-pg")).deleteUserByEmail(email);
  return (await import("./verification-json")).deleteUserByEmail(email);
}

export async function getEmailVerifiedAtByEmail(email: string): Promise<string | null> {
  if (usePostgres()) return (await import("./verification-pg")).getEmailVerifiedAtByEmail(email);
  return (await import("./verification-json")).getEmailVerifiedAtByEmail(email);
}
