"use client";

import { useEffect, useState } from "react";
import type { JobApplication, JobStatus } from "@/types/database";
import { toTitle } from "@/lib/date-utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DevApiSection } from "@/components/dashboard/DevApiSection";
import { ResumeManager } from "@/components/settings/ResumeManager";

interface SettingsViewProps {
  userEmail: string | null;
  userId: string | null;
  applications: JobApplication[];
  statusCounts: Record<JobStatus, number>;
  onLogout: () => void;
}

export function SettingsView({
  userEmail,
  userId,
  applications,
  statusCounts,
  onLogout,
}: SettingsViewProps) {
  return (
    <div className="grid grid-cols-12 gap-4">
      <Card className="col-span-12 md:col-span-6 p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Account</h2>
        <p className="text-sm text-slate-900 break-all">{userEmail ?? "Guest"}</p>
        <p className="tnum text-sm text-slate-500 mt-2">
          {applications.length} application{applications.length === 1 ? "" : "s"} tracked
        </p>
        <div className="mt-4">
          <Button variant="dark" onClick={onLogout}>
            Log out
          </Button>
        </div>
      </Card>
      <Card className="col-span-12 md:col-span-6 p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Board summary</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(statusCounts) as JobStatus[]).map((s) => (
            <span
              key={s}
              className="tnum text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
            >
              {toTitle(s)} · {statusCounts[s]}
            </span>
          ))}
        </div>
      </Card>
      <div className="col-span-12">
        <DevApiSection />
      </div>
      <div className="col-span-12">
        <ResumeManager userId={userId} />
      </div>
      <div className="col-span-12">
        <ClipperSetupCard userId={userId} />
      </div>
    </div>
  );
}

function ClipperSetupCard({ userId }: { userId: string | null }) {
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    fetch("/api/clipper/token")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load clipper token");
        if (!cancelled) setToken(data.token);
      })
      .catch((err) => {
        if (!cancelled) setTokenError(err instanceof Error ? err.message : "Could not load token");
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  function handleCopy() {
    if (!token) return;
    navigator.clipboard
      .writeText(token)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => setCopied(false));
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-slate-900 mb-1">Clipper setup</h2>
      <p className="text-xs text-slate-500 mb-3">
        Paste this token once into the Huntern Chrome extension popup to connect it.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="tnum flex-1 min-w-52 text-xs bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 break-all">
          {token ?? (tokenError ? "Unavailable" : "Loading...")}
        </code>
        <Button variant="secondary" onClick={handleCopy} disabled={!token}>
          {copied ? "Copied!" : "Copy token"}
        </Button>
      </div>
      {tokenError && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {tokenError}
        </p>
      )}
    </Card>
  );
}
