import { hashPassword } from "@/lib/auth";
import { normalizeEmail } from "@/lib/auth";
import { findUserByEmail, updatePasswordHash } from "@/lib/users";
import {
  consumeVerification,
  findVerification,
  incrementAttempts,
} from "@/lib/verification";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;

/**
 * Сброс пароля по коду. Требует: email, код, новый пароль.
 * После успеха код потребляется и пароль меняется тотально;
 * существующие сессии не инвалидируются (кастомный cookie-based auth —
 * сессии без сохранённого состояния невозможно аннулировать без расширения схемы;
 * клиенту это не критично, он логинится заново по новому паролю).
 */
export async function POST(request: Request) {
  let body: { email?: string; code?: string; password?: string; confirmPassword?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const email = normalizeEmail(String(body?.email ?? ""));
  const code = String(body?.code ?? "").trim();
  const password = String(body?.password ?? "");
  const confirmPassword = String(body?.confirmPassword ?? "");
  if (!email || !code) {
    return Response.json({ error: "Введите email и код." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return Response.json({ error: "Пароли не совпадают." }, { status: 400 });
  }
  if (password.length < 8) {
    return Response.json({ error: "Пароль должен быть не короче 8 символов." }, { status: 400 });
  }
  if (password.length > 72) {
    return Response.json({ error: "Пароль не длиннее 72 символов." }, { status: 400 });
  }
  const user = await findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return Response.json({ error: "Неверный email или код." }, { status: 400 });
  }
  const verification = await findVerification(email, "reset");
  if (!verification) {
    return Response.json({ error: "Код не найден. Запросите новый код." }, { status: 404 });
  }
  if (new Date(verification.expiresAt).getTime() < Date.now()) {
    await consumeVerification(email, "reset");
    return Response.json({ error: "Код устарел. Запросите новый код." }, { status: 410 });
  }
  if (verification.attempts >= MAX_ATTEMPTS) {
    await consumeVerification(email, "reset");
    return Response.json({ error: "Слишком много неверных попыток. Запросите новый код." }, { status: 429 });
  }
  if (verification.code !== code) {
    const attempts = await incrementAttempts(email, "reset");
    return Response.json(
      { error: `Неверный код. Попыток осталось: ${Math.max(MAX_ATTEMPTS - attempts, 0)}.` },
      { status: 401 },
    );
  }

  await updatePasswordHash(user.email, hashPassword(password));
  await consumeVerification(email, "reset");

  return Response.json({ ok: true, email: user.email });
}
