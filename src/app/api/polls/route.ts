import { supabaseAdmin } from "@/lib/supabase-admin";
import { getSessionUser, unauthorized } from "@/lib/api-auth";

// GET /api/polls -> polls with options + vote totals
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { data: polls, error } = await supabaseAdmin
    .from("offer_polls")
    .select("id, title, created_at, poll_options(id, label, votes, job_application_id)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(polls ?? []);
}

// POST /api/polls { title, options: [{ job_application_id, label }] }
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  let body: {
    title?: string;
    options?: { job_application_id?: string; label?: string }[];
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.title?.trim()) return Response.json({ error: "Title required" }, { status: 400 });
  const options = (body.options ?? []).filter((o) => o.label?.trim());
  if (options.length < 2) {
    return Response.json({ error: "Pick at least 2 offers to compare" }, { status: 400 });
  }

  const { data: poll, error: pollError } = await supabaseAdmin
    .from("offer_polls")
    .insert({ user_id: user.id, title: body.title.trim() })
    .select("id, title, created_at")
    .single();
  if (pollError || !poll) {
    return Response.json({ error: pollError?.message ?? "Failed to create poll" }, { status: 500 });
  }

  const { data: inserted, error: optError } = await supabaseAdmin
    .from("poll_options")
    .insert(
      options.map((o) => ({
        poll_id: poll.id,
        job_application_id: o.job_application_id ?? null,
        label: o.label!.trim(),
      }))
    )
    .select("id, label, votes, job_application_id");

  if (optError) {
    await supabaseAdmin.from("offer_polls").delete().eq("id", poll.id);
    return Response.json({ error: optError.message }, { status: 500 });
  }

  return Response.json({ ...poll, poll_options: inserted ?? [] }, { status: 201 });
}

// DELETE /api/polls?id=...
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("offer_polls")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
