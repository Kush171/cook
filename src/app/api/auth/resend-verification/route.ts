import { getSessionFromCookies } from "@/lib/auth";
import { sendVerificationCode } from "@/lib/email";
import { findUserById } from "@/lib/users";
import { createVerification, findVerification, generateCode } from "@/lib/verification";

export const dynamic = "force-dynamic";

const VERIFY_TTL_MS = 15 * 60 * 1000; // 15 минут
const RESEND_COOLDOWN_MS = 60 * 1000; // повторная отправка не чаще раза в минуту

/**
 * Повторная отправка кода подтверждения email.
 * Только для авторизованного пользователя с неподтверждённой почтой.
 * Сессия — это guard от отправки кодов произвольным адресам.
 */
export async function POST(request: Request) {
  const session = getSessionFromCookies(request.headers.get("cookie"));
  if (!session) {
    return Response.json({ error: "Войдите в аккаунт, чтобы отправить код заново." }, { status: 401 });
  }
  const user = await findUserById(session.userId);
  if (!user) {
    return Response.json({ error: "Не удалось найти аккаунт." }, { status: 404 });
  }
  if (user.emailVerifiedAt) {
    return Response.json({ ok: true, alreadyVerified: true });
  }

  const existing = await findVerification(user.email, "verify");
  if (existing) {
    const ageMs = Date.now() - new Date(existing.createdAt).getTime();
    if (ageMs < RESEND_COOLDOWN_MS) {
      // Не чаще раза в минуту: считаем, что письмо успело уйти.
      return Response.json({ ok: true, sent: false, cooldown: true });
    }
  }

  const code = generateCode();
  const sent = await sendVerificationCode(user.email, code);
  if (!sent.ok) {
    return Response.json(
      { error: "Не удалось отправить письмо подтверждения. Попробуйте позже." },
      { status: 503 },
    );
  }
  await createVerification(user.email, code, VERIFY_TTL_MS);

  return Response.json({ ok: true, sent: true });
}
