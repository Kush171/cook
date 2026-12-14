import { createSessionToken, sessionCookieHeader } from "@/lib/auth";
import { findOrCreateGoogleUser } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return Response.json(
      {
        error:
          "Google-вход не настроен на этом сервере. Задайте GOOGLE_CLIENT_ID и NEXT_PUBLIC_GOOGLE_CLIENT_ID в среде (см. .env.example).",
      },
      { status: 503 },
    );
  }
  let body: { credential?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const credential = String(body?.credential ?? "");
  if (!credential) {
    return Response.json({ error: "Отсутствует Google-токен." }, { status: 400 });
  }
  const infoResponse = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
    { cache: "no-store" },
  ).catch(() => null);
  if (!infoResponse || !infoResponse.ok) {
    return Response.json({ error: "Google не ответил на проверку токена. Проверьте подключение." }, { status: 503 });
  }
  const data = (await infoResponse.json()) as {
    error?: string;
    aud?: string;
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
    email_verified?: string;
    exp?: string;
  };
  const exp = Number(data.exp ?? 0);
  if (data.error || !data.sub || data.aud !== clientId || data.email_verified !== "true" || !exp || exp * 1000 < Date.now()) {
    return Response.json({ error: "Google не подтвердил токен входа." }, { status: 401 });
  }
  const user = await findOrCreateGoogleUser({
    email: String(data.email ?? "").trim().toLowerCase(),
    name: String(data.name ?? "").trim() || "Участник",
    avatarUrl: data.picture ?? null,
    googleSub: data.sub,
  });
  if (!user) {
    return Response.json({ error: "Не удалось создать или найти аккаунт." }, { status: 500 });
  }
  const token = createSessionToken(user.id);
  const response = Response.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
  });
  response.headers.append("Set-Cookie", sessionCookieHeader(token));
  return response;
}
