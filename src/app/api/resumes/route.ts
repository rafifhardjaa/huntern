import { supabaseAdmin } from "@/lib/supabase-admin";
import { getSessionUser, unauthorized } from "@/lib/api-auth";

const MAX_CONTENT_CHARS = 20000;

const RESUME_COLUMNS =
  "id, title, content, is_default, created_at, updated_at";

// GET /api/resumes -> saved resumes, default first
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { data, error } = await supabaseAdmin
    .from("user_resumes")
    .select(RESUME_COLUMNS)
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data ?? []);
}

// POST /api/resumes { id?, title?, content, is_default? }
// Without `id` this creates a resume; with `id` it updates that resume.
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  let body: {
    id?: string;
    title?: string;
    content?: string;
    is_default?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const content = body.content?.trim() ?? "";
  if (content.length < 20) {
    return Response.json(
      { error: "Resume text is too short (minimum 20 characters)" },
      { status: 400 }
    );
  }
  if (content.length > MAX_CONTENT_CHARS) {
    return Response.json(
      { error: `Resume text is too long (max ${MAX_CONTENT_CHARS} characters)` },
      { status: 400 }
    );
  }

  const makeDefault = body.is_default ?? false;

  // Only one default per user, so clear the previous one first.
  if (makeDefault) {
    const { error: clearError } = await supabaseAdmin
      .from("user_resumes")
      .update({ is_default: false })
      .eq("user_id", user.id)
      .eq("is_default", true);
    if (clearError) return Response.json({ error: clearError.message }, { status: 500 });
  }

  if (body.id) {
    const { data, error } = await supabaseAdmin
      .from("user_resumes")
      .update({
        title: body.title?.trim() || undefined,
        content,
        ...(makeDefault ? { is_default: true } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.id)
      .eq("user_id", user.id)
      .select(RESUME_COLUMNS)
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data);
  }

  // First resume for the account becomes the default automatically.
  const { count } = await supabaseAdmin
    .from("user_resumes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { data, error } = await supabaseAdmin
    .from("user_resumes")
    .insert({
      user_id: user.id,
      title: body.title?.trim() || "My Resume",
      content,
      is_default: makeDefault || (count ?? 0) === 0,
    })
    .select(RESUME_COLUMNS)
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data, { status: 201 });
}

// DELETE /api/resumes?id=...
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("user_resumes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
