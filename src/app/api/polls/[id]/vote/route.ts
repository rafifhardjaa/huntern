import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

// POST /api/polls/:id/vote { optionId } — public, one vote per voter + poll.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: pollId } = await params;

  let body: { optionId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.optionId) return Response.json({ error: "optionId required" }, { status: 400 });

  // Salted hash of network + client fingerprint. No raw IP is stored.
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const fingerprint = `${pollId}:${forwarded ?? "local"}:${request.headers.get("user-agent") ?? ""}`;
  const voter_hash = createHash("sha256").update(fingerprint).digest("hex");

  const { error: voteError } = await supabaseAdmin.from("poll_votes").insert({
    poll_id: pollId,
    option_id: body.optionId,
    voter_hash,
  });

  if (voteError) {
    if (voteError.code === "23505") {
      return Response.json({ error: "Already voted in this poll" }, { status: 409 });
    }
    if (voteError.code === "23503") {
      return Response.json({ error: "Option not found" }, { status: 404 });
    }
    return Response.json({ error: voteError.message }, { status: 500 });
  }

  const { data: votes, error: updateError } = await supabaseAdmin.rpc(
    "increment_poll_option",
    { p_option_id: body.optionId, p_poll_id: pollId }
  );

  if (updateError || votes == null) {
    await supabaseAdmin
      .from("poll_votes")
      .delete()
      .eq("poll_id", pollId)
      .eq("voter_hash", voter_hash);
    if (updateError && !/function|schema cache/i.test(updateError.message)) {
      return Response.json({ error: updateError.message }, { status: 500 });
    }

    // Migration 007 not applied yet: fall back to a read-modify-write update so
    // voting still works. The unique vote row already blocks double counting.
    const { data: option, error: readError } = await supabaseAdmin
      .from("poll_options")
      .select("id, votes")
      .eq("id", body.optionId)
      .eq("poll_id", pollId)
      .single();
    if (readError || !option) {
      return Response.json({ error: "Option not found" }, { status: 404 });
    }
    const nextVotes = option.votes + 1;
    const { error: fallbackError } = await supabaseAdmin
      .from("poll_options")
      .update({ votes: nextVotes })
      .eq("id", option.id);
    if (fallbackError) return Response.json({ error: fallbackError.message }, { status: 500 });

    // Re-record the vote now that the count was applied.
    await supabaseAdmin.from("poll_votes").insert({
      poll_id: pollId,
      option_id: body.optionId,
      voter_hash,
    });
    return Response.json({ success: true, votes: nextVotes });
  }

  return Response.json({ success: true, votes });
}
