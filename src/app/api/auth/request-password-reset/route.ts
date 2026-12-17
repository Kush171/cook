import { sendPasswordResetCode } from "@/lib/email";
import { isValidEmail, normalizeEmail } from "@/lib/auth";
import { findUserByEmail } from "@/lib/users";
import {
  createVerification,
  findVerification,
  generateCode,
} from "@/lib/verification";

export const dynamic = "force-dynamic";

const RESET_TTL_MS = 15 * 60 * 1000; // 15 минут
const RESEND_COOLDOWN_MS = 60 * 1000; // повторная отправка не чаще раза в минуту

/**
 * Запрос сброса пароля.
 * Всегда возвращает ok:true (не раскрываем существование аккаунта),
 * но письмо отправляется только если пользователь существует и у него есть пароль.
 */
export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const email = normalizeEmail(String(body?.email ?? ""));
  if (!isValidEmail(email)) {
    return Response.json(
      { ok: true, sent: true, generic: true },
      { status: 200 },
    );
  }
  const user = await findUserByEmail(email);
  if (!user || !user.passwordHash) {
    // Не раскрываем факт существования аккаунта и его типа (Google-only).
    return Response.json({ ok: true, sent: true, generic: true });
  }

  const existing = await findVerification(email, "reset");
  if (existing) {
    const ageMs = Date.now() - new Date(existing.createdAt).getTime();
    if (ageMs < RESEND_COOLDOWN_MS) {
      // Тише 60 секунд с прошлой отправкой — считаем, что письмо уже ушло.
      return Response.json({ ok: true, sent: true, generic: true });
    }
  }

  const code = generateCode();
  const sent = await sendPasswordResetCode(user.email, code);
  if (!sent.ok) {
    return Response.json(
      { error: "Не удалось отправить письмо для сброса пароля. Попробуйте позже." },
      { status: 503 },
    );
  }
  await createVerification(user.email, code, RESET_TTL_MS, "reset");

  return Response.json({ ok: true, sent: true });
}
