import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getSessionUser, unauthorized } from "@/lib/api-auth";

const DEVICES = ["desktop", "mobile", "tablet"] as const;
const DEVICE_FILL: Record<(typeof DEVICES)[number], string> = {
  desktop: "#0F766E",
  mobile: "#D97706",
  tablet: "#7C6BAE",
};

function genCode(length = 6): string {
  return randomBytes(length)
    .toString("base64url")
    .replace(/[^a-zA-Z0-9]/g, "x")
    .slice(0, length);
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

// GET /api/links -> links with click counts
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { data: links, error } = await supabaseAdmin
    .from("resume_links")
    .select("id, title, original_url, short_code, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const ids = (links ?? []).map((l) => l.id);
  const counts: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  const byDevice: Record<string, number> = { desktop: 0, mobile: 0, tablet: 0 };

  if (ids.length > 0) {
    // Exact counts instead of summing a capped page of rows.
    const [perLink, perDevice] = await Promise.all([
      Promise.all(
        ids.map((id) =>
          supabaseAdmin
            .from("link_clicks")
            .select("id", { count: "exact", head: true })
            .eq("link_id", id)
        )
      ),
      Promise.all(
        DEVICES.map((device) =>
          supabaseAdmin
            .from("link_clicks")
            .select("id", { count: "exact", head: true })
            .in("link_id", ids)
            .eq("device_type", device)
        )
      ),
    ]);

    const failed = [...perLink, ...perDevice].find((r) => r.error);
    if (failed?.error) return Response.json({ error: failed.error.message }, { status: 500 });

    ids.forEach((id, i) => {
      counts[id] = perLink[i].count ?? 0;
    });
    DEVICES.forEach((device, i) => {
      byDevice[device] = perDevice[i].count ?? 0;
    });
  }

  return Response.json({
    links: (links ?? []).map((l) => ({ ...l, clicks: counts[l.id] ?? 0 })),
    stats: {
      total_clicks: Object.values(counts).reduce((s, n) => s + n, 0),
      by_device: DEVICES.map((device) => ({
        device: device.charAt(0).toUpperCase() + device.slice(1),
        clicks: byDevice[device] ?? 0,
        fill: DEVICE_FILL[device],
      })),
    },
  });
}

// POST /api/links { title, original_url } -> created link
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  let body: { title?: string; original_url?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.title?.trim()) return Response.json({ error: "Title required" }, { status: 400 });
  const original_url = normalizeUrl(body.original_url ?? "");
  if (!original_url) return Response.json({ error: "Valid http(s) URL required" }, { status: 400 });

  for (let attempt = 0; attempt < 5; attempt++) {
    const short_code = genCode();
    const { data, error } = await supabaseAdmin
      .from("resume_links")
      .insert({
        user_id: user.id,
        title: body.title.trim(),
        original_url,
        short_code,
      })
      .select("id, title, original_url, short_code, created_at")
      .single();
    if (!error) return Response.json({ ...data, clicks: 0 }, { status: 201 });
    if (!/duplicate|unique/i.test(error.message)) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  }
  return Response.json({ error: "Could not generate unique code, try again" }, { status: 500 });
}

// DELETE /api/links?id=... -> delete link (clicks cascade)
export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("resume_links")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
