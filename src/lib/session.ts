import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Извлекает userId текущей сессии из защищённых httpOnly-кук.
 * Возвращает null, если сессия отсутствует или недействительна.
 */
export async function getSessionUserId(): Promise<number | null> {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    const session = token ? verifySessionToken(decodeURIComponent(token)) : null;
    return session?.userId ?? null;
  } catch {
    return null;
  }
}

/**
 * Для страниц-обработчиков: если сессии нет — редирект на /login.
 * Proxy уже обеспечивает перенаправление, но страницы не должны
 * ни при каких обстоятельствах читать данные без сессии.
 */
export async function requireSessionUserId(): Promise<number> {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return userId;
}

/**
 * Для API-маршрутов: возвращает userId сессии или null.
 * Маршрут должен сам вернуть 401, если null.
 */
export async function apiSessionUserId(): Promise<number | null> {
  return getSessionUserId();
}

export function unauthorizedResponse(): Response {
  return Response.json({ error: "Не авторизовано." }, { status: 401 });
}
