import { getSessionFromCookies } from "@/lib/auth";
import { findUserById } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = getSessionFromCookies(request.headers.get("cookie"));
  if (!session) return Response.json({ user: null });
  const user = await findUserById(session.userId);
  if (!user) return Response.json({ user: null });
  return Response.json({
    user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
  });
}
