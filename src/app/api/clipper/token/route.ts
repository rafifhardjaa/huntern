import { getSessionUser, unauthorized } from "@/lib/api-auth";
import { signClipperToken } from "@/lib/clipper-token";

// GET /api/clipper/token -> opaque token the extension stores instead of the user id.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  return Response.json({ token: signClipperToken(user.id) });
}
