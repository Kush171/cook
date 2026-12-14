import { createSessionToken, verifyPassword, normalizeEmail, sessionCookieHeader } from "@/lib/auth";
import { findUserByEmail } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const email = normalizeEmail(String(body?.email ?? ""));
  const password = String(body?.password ?? "");
  if (!email || !password) {
    return Response.json({ error: "Введите email и пароль." }, { status: 400 });
  }
  const user = await findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return Response.json({ error: "Такого аккаунта нет или он создан через Google." }, { status: 401 });
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return Response.json({ error: "Неверный email или пароль." }, { status: 401 });
  }
  const token = createSessionToken(user.id);
  const response = Response.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
  });
  response.headers.append("Set-Cookie", sessionCookieHeader(token));
  return response;
}
