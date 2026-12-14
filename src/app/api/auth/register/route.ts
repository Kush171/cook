import { createSessionToken, hashPassword, isValidEmail, normalizeEmail, sessionCookieHeader } from "@/lib/auth";
import { createUser, findUserByEmail } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { firstName?: string; lastName?: string; name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const firstName = String(body?.firstName ?? "").trim().slice(0, 40);
  const lastName = String(body?.lastName ?? "").trim().slice(0, 40);
  const email = normalizeEmail(String(body?.email ?? ""));
  const password = String(body?.password ?? "");
  if (firstName.length < 2) {
    return Response.json({ error: "Введите имя (мин. 2 символа)." }, { status: 400 });
  }
  if (lastName.length < 2) {
    return Response.json({ error: "Введите фамилию (мин. 2 символа)." }, { status: 400 });
  }
  const name = `${firstName} ${lastName}`.trim().slice(0, 60);
  if (!isValidEmail(email)) {
    return Response.json({ error: "Некорректный email." }, { status: 400 });
  }
  if (password.length < 8) {
    return Response.json({ error: "Пароль должен быть не короче 8 символов." }, { status: 400 });
  }
  if (password.length > 72) {
    return Response.json({ error: "Пароль не длиннее 72 символов." }, { status: 400 });
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    return Response.json(
      { error: "Такой аккаунт уже существует. Войдите или используйте другой email." },
      { status: 409 },
    );
  }
  const user = await createUser({
    name,
    email,
    passwordHash: hashPassword(password),
    googleSub: null,
    avatarUrl: null,
  });
  if (!user) {
    return Response.json({ error: "Не удалось создать аккаунт. Попробуйте позже." }, { status: 500 });
  }
  const token = createSessionToken(user.id);
  const response = Response.json(
    { ok: true, user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } },
    { status: 201 },
  );
  response.headers.append("Set-Cookie", sessionCookieHeader(token));
  return response;
}
