import { mutate, read, store } from "@/data/store";
import type { StoredEmailVerification } from "@/data/store";

export type VerificationPurpose = "verify" | "reset";

function toStored(row: StoredEmailVerification): StoredEmailVerification {
  return { ...row, purpose: row.purpose === "reset" ? "reset" : "verify" };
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
  return mutate((data) => {
    const normalized = email.trim().toLowerCase();
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();
    // Удаляем предыдущие коды этого email (независимо от цели)
    data.emailVerifications = data.emailVerifications.filter((item) => item.email !== normalized);
    const id = store.nextId(data, "emailVerifications");
    const row: StoredEmailVerification = {
      id,
      email: normalized,
      code,
      purpose,
      attempts: 0,
      expiresAt,
      createdAt: new Date().toISOString(),
    };
    data.emailVerifications.push(row);
    return toStored(row);
  });
}

export async function findVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<StoredEmailVerification | null> {
  const normalized = email.trim().toLowerCase();
  return read((data) => {
    const row = data.emailVerifications.find((item) => item.email === normalized && item.purpose === purpose) ?? null;
    return row ? toStored(row) : null;
  });
}

export async function incrementAttempts(email: string, purpose: VerificationPurpose = "verify"): Promise<number> {
  return mutate((data) => {
    const normalized = email.trim().toLowerCase();
    const row = data.emailVerifications.find((item) => item.email === normalized && item.purpose === purpose);
    if (!row) return 0;
    row.attempts += 1;
    return row.attempts;
  });
}

export async function consumeVerification(email: string, purpose: VerificationPurpose = "verify"): Promise<void> {
  return mutate((data) => {
    const normalized = email.trim().toLowerCase();
    data.emailVerifications = data.emailVerifications.filter((item) => !(item.email === normalized && item.purpose === purpose));
  });
}

export async function markVerifiedByEmail(email: string): Promise<void> {
  return mutate((data) => {
    const normalized = email.trim().toLowerCase();
    const user = data.users.find((item) => item.email === normalized);
    if (user) user.emailVerifiedAt = new Date().toISOString();
  });
}

export async function deleteUserByEmail(email: string): Promise<void> {
  return mutate((data) => {
    const normalized = email.trim().toLowerCase();
    data.users = data.users.filter((user) => user.email !== normalized);
    data.emailVerifications = data.emailVerifications.filter((item) => item.email !== normalized);
  });
}

export async function getEmailVerifiedAtByEmail(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  return read((data) => {
    const user = data.users.find((item) => item.email === normalized);
    return user?.emailVerifiedAt ?? null;
  });
}
