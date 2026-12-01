"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { JobApplication } from "@/types/database";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/field";
import { useApiResource } from "@/lib/use-api-resource";

interface PollOption {
  id: string;
  label: string;
  votes: number;
  job_application_id: string | null;
}

interface Poll {
  id: string;
  title: string;
  created_at: string;
  poll_options: PollOption[];
}

export function PollsView({
  userId,
  offeredJobs,
}: {
  userId: string | null;
  offeredJobs: JobApplication[];
}) {
  const { data: polls, setData: setPolls, loading, error, setError } = useApiResource<Poll[]>(
    userId ? "/api/polls" : null,
    (json) => json as Poll[],
    [],
    "polls"
  );
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  // Live vote updates on owner's screen
  useEffect(() => {
    if (polls.length === 0) return;
    const channel = supabase
      .channel("owner-polls")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "poll_options" },
        (payload) => {
          const updated = payload.new as { id: string; votes: number };
          setPolls((prev) =>
            prev.map((p) => ({
              ...p,
              poll_options: p.poll_options.map((o) =>
                o.id === updated.id ? { ...o, votes: updated.votes } : o
              ),
            }))
          );
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [polls.length, setPolls]);

  function toggleJob(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (!title.trim()) {
      setError("Add a question for voters first");
      return;
    }
    if (selected.length < 2) {
      setError("Pick at least two offers to compare");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const options = selected
        .map((id) => offeredJobs.find((j) => j.id === id))
        .filter((j): j is JobApplication => Boolean(j))
        .map((j) => ({
          job_application_id: j.id,
          label: `${j.position_title} @ ${j.company_name}`,
        }));
      const res = await fetch("/api/polls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, options }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to create poll");
      setPolls((prev) => [json as Poll, ...prev]);
      setTitle("");
      setSelected([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create poll");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/polls?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? "Failed to delete poll");
      }
      setPolls((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete poll");
    }
  }

  function handleCopy(id: string) {
    navigator.clipboard
      .writeText(`${window.location.origin}/poll/${id}`)
      .then(() => {
        setCopied(id);
        setTimeout(() => setCopied(null), 1500);
      })
      .catch(() => setError("Could not copy to the clipboard"));
  }

  return (
    <div className="space-y-4">
      <section aria-label="Create offer poll" className="bg-white rounded-xl border border-slate-200">
        <header className="px-4 py-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Compare offers: new poll</h2>
        </header>
        <form onSubmit={handleCreate} className="p-4 space-y-4">
          <div>
            <label htmlFor="poll-title" className="block text-sm font-semibold text-slate-700 mb-1">
              Poll question
            </label>
            <input
              id="poll-title"
              name="poll-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Which offer should I take?"
              className={`w-full ${inputClass}`}
            />
          </div>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-700 mb-1">
              Pick offers (at least 2)
            </legend>
            {offeredJobs.length === 0 ? (
              <p className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg p-4 text-center bg-slate-50">
                No offered jobs yet. Move cards to Offered first.
              </p>
            ) : (
              <div className="space-y-2">
                {offeredJobs.map((job) => (
                  <label
                    key={job.id}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors ${
                      selected.includes(job.id)
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(job.id)}
                      onChange={() => toggleJob(job.id)}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                    <span className="text-sm font-medium text-slate-900">
                      {job.position_title} · {job.company_name}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-xs font-medium text-rose-700 rounded-lg bg-rose-50 border border-rose-200 p-2">
              {error}
            </p>
          )}
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? "Creating..." : "Create poll and get share link"}
          </Button>
        </form>
      </section>

      {loading ? (
        <p className="text-xs font-medium text-slate-500 animate-pulse">Loading polls...</p>
      ) : polls.length === 0 ? (
        <p className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg p-4 text-center bg-white">
          No polls yet. Create one above to compare offers with friends.
        </p>
      ) : (
        polls.map((poll) => {
          const total = poll.poll_options.reduce((s, o) => s + o.votes, 0);
          return (
            <article key={poll.id} className="bg-white rounded-xl border border-slate-200">
              <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">{poll.title}</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(poll.id)}
                    className="tap text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                  >
                    {copied === poll.id ? "Copied!" : "Copy link"}
                  </button>
                  <ConfirmButton
                    onConfirm={() => handleDelete(poll.id)}
                    label="Delete"
                    confirmLabel="Confirm?"
                    className="tap text-xs font-semibold px-2.5 py-1 rounded-lg text-rose-700 hover:bg-rose-50 transition-colors"
                  />
                </div>
              </header>
              <div className="p-4 space-y-2">
                <p className="tnum text-xs text-slate-500">
                  /poll/{poll.id.slice(0, 8)}... · {total} votes · live
                </p>
                {poll.poll_options.map((opt) => {
                  const pct = total === 0 ? 0 : Math.round((opt.votes / total) * 100);
                  return (
                    <div key={opt.id} className="rounded-lg border border-slate-200 p-2.5">
                      <div className="flex justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-slate-900">{opt.label}</span>
                        <span className="tnum text-xs text-slate-500">
                          {opt.votes} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all motion-reduce:transition-none"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
