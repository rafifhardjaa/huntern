"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { inputClass } from "@/components/ui/field";

function authMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Email or password is incorrect.";
  if (/email not confirmed/i.test(message)) {
    return "Confirm your email first. Check your inbox for the link.";
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return "Cannot reach the server. Check your connection and try again.";
  }
  if (/user already registered|email already exists/i.test(message)) {
    return "An account with that email already exists. Log in instead.";
  }
  if (/password should be at least/i.test(message)) {
    return "Choose a password with at least 6 characters.";
  }
  if (/email rate limit|over_email_send_rate_limit/i.test(message)) {
    return "Too many sign-up emails sent. Wait a few minutes, then try again.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a minute, then try again.";
  }
  if (/is invalid|email_address_invalid/i.test(message)) {
    return "That email address is not valid. Check for typos and try again.";
  }
  if (/signups? (are )?not allowed|signup is disabled|email signups are disabled/i.test(message)) {
    return "New sign-ups are currently disabled. Contact the app owner.";
  }
  if (/database error saving new user/i.test(message)) {
    return "We could not create your account. Please try again in a moment.";
  }
  if (message.trim()) return message;
  return "Something went wrong. Try again in a moment.";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"auth" | "reset" | null>(null);
  const loading = busy !== null;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSignup, setIsSignup] = useState(false);
  const router = useRouter();

  const submitLabel =
    busy === "auth"
      ? isSignup
        ? "Creating account..."
        : "Logging in..."
      : busy === "reset"
        ? "Sending reset link..."
        : isSignup
          ? "Sign up"
          : "Log in";

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("auth");
    setError(null);
    setNotice(null);

    try {
      if (isSignup) {
        const { data, error: signUpErr } = await supabase.auth.signUp({ email, password });
        if (signUpErr) throw signUpErr;

        if (data.session) {
          router.push("/");
        } else {
          setNotice(
            "Account created. Check your inbox for a confirmation link, then log in."
          );
          setIsSignup(false);
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        router.push("/");
      }
    } catch (err) {
      setError(authMessage(err instanceof Error ? err.message : ""));
    } finally {
      setBusy(null);
    }
  };

  async function handleForgotPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Enter your email first, then choose Forgot password.");
      return;
    }
    setBusy("reset");
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) throw err;
      setNotice("If that address has an account, a reset link is on its way.");
    } catch (err) {
      setError(authMessage(err instanceof Error ? err.message : ""));
    } finally {
      setBusy(null);
    }
  }

  return (
    <main id="main" className="w-full min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 md:p-8">
        <p className="text-sm font-semibold tracking-tight text-indigo-700">Huntern</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1 mb-1">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          {isSignup ? "Start tracking applications in seconds." : "Log in to your job tracker."}
        </p>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-sm font-semibold text-slate-700 mb-1">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-semibold text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={`${inputClass} pr-11`}
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="tap absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="tap w-full bg-indigo-600 text-white text-sm font-semibold rounded-lg py-2.5 px-4 hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {submitLabel}
          </button>
          {!isSignup && (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
              className="tap w-full text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50"
            >
              Forgot password?
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError(null);
              setNotice(null);
            }}
            className="tap w-full text-sm font-medium text-indigo-700 hover:text-indigo-800"
          >
            {isSignup ? "Already have an account? Log in" : "Need an account? Sign up"}
          </button>
        </form>
      </div>
    </main>
  );
}
