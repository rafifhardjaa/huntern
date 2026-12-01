"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { inputClass } from "@/components/ui/field";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!cancelled) {
        setReady(Boolean(user));
        setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Choose a password with at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setDone(true);
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setError(
        err instanceof Error && /session/i.test(err.message)
          ? "This reset link has expired. Request a new one from the login page."
          : "Could not update your password. Try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main id="main" className="w-full min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 md:p-8">
        <p className="text-sm font-semibold tracking-tight text-indigo-700">Huntern</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1 mb-1">
          Choose a new password
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          Use at least 6 characters. You will be logged in with it from now on.
        </p>

        {checking ? (
          <p className="text-sm text-slate-500 animate-pulse">Checking your reset link...</p>
        ) : !ready ? (
          <div className="space-y-4">
            <p role="alert" className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
              This reset link is invalid or has expired.
            </p>
            <Link
              href="/login"
              className="tap inline-block w-full text-center bg-indigo-600 text-white text-sm font-semibold rounded-lg py-2.5 px-4 hover:bg-indigo-700 transition-colors"
            >
              Request a new link
            </Link>
          </div>
        ) : done ? (
          <p role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
            Password updated. Taking you to the login page.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-sm font-semibold text-slate-700 mb-1">
                New password
              </label>
              <input
                id="new-password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                required
                minLength={6}
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="block text-sm font-semibold text-slate-700 mb-1">
                Confirm password
              </label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
                required
                minLength={6}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="tap w-full bg-indigo-600 text-white text-sm font-semibold rounded-lg py-2.5 px-4 hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {saving ? "Saving..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
