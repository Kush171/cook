import { getSessionFromCookies } from "@/lib/auth";
import { createSessionToken, sessionCookieHeader } from "@/lib/auth";
import { normalizeEmail } from "@/lib/auth";
import {
  consumeVerification,
  findVerification,
  getEmailVerifiedAtByEmail,
  incrementAttempts,
  markVerifiedByEmail,
} from "@/lib/verification";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  const session = getSessionFromCookies(request.headers.get("cookie"));
  let body: { email?: string; code?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const email = normalizeEmail(String(body?.email ?? ""));
  const code = String(body?.code ?? "").trim();
  if (!email || !code) {
    return Response.json({ error: "Введите email и код подтверждения." }, { status: 400 });
  }
  // Сессия, если есть, должна соответствовать email, который подтверждается
  // (иначе это попытка авторизовать другой аккаунт без пароля — такой код нельзя принимать).
  if (session) {
    const sessionUser = await (await import("@/lib/users")).findUserById(session.userId);
    if (sessionUser && normalizeEmail(sessionUser.email) !== email) {
      return Response.json({ error: "Подтвердить email можно только для своей учётной записи." }, { status: 409 });
    }
  }

  const verification = await findVerification(email);
  if (!verification) {
    return Response.json({ error: "Код подтверждения не найден. Зарегистрируйтесь заново или войдите заново." }, { status: 404 });
  }
  if (new Date(verification.expiresAt).getTime() < Date.now()) {
    await consumeVerification(email);
    return Response.json({ error: "Код устарел. Зарегистрируйтесь снова или запросить новый код." }, { status: 410 });
  }
  if (verification.attempts >= MAX_ATTEMPTS) {
    await consumeVerification(email);
    return Response.json({ error: "Слишком много неверных попыток. Запросите новый код." }, { status: 429 });
  }
  if (verification.code !== code) {
    const attempts = await incrementAttempts(email);
    return Response.json(
      { error: `Неверный код. Попыток осталось: ${Math.max(MAX_ATTEMPTS - attempts, 0)}.` },
      { status: 401 },
    );
  }

  await consumeVerification(email);
  await markVerifiedByEmail(email);

  const user = await (await import("@/lib/users")).findUserByEmail(email);
  if (!user) {
    return Response.json({ error: "Не удалось найти аккаунт." }, { status: 404 });
  }
  return Response.json({
    ok: true,
    verified: true,
    user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, emailVerifiedAt: new Date().toISOString() },
  });
}

// Автоматический GET-запрос — показывает текущий статус верификации email.
export async function GET(request: Request) {
  const session = getSessionFromCookies(request.headers.get("cookie"));
  if (!session) return Response.json({ verified: false, email: null });
  const user = await (await import("@/lib/users")).findUserById(session.userId);
  if (!user) return Response.json({ verified: false, email: null });
  const verifiedAt = await getEmailVerifiedAtByEmail(user.email);
  return Response.json({ verified: Boolean(verifiedAt), email: user.email, emailVerifiedAt: verifiedAt });
}
