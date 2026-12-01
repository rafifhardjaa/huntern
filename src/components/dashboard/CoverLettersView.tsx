"use client";

import { useState } from "react";
import type { JobApplication } from "@/types/database";
import { toTitle } from "@/lib/date-utils";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/dashboard/EmptyState";

interface CoverLettersViewProps {
  applications: JobApplication[];
  onAdd: () => void;
  onSelect: (application: JobApplication) => void;
}

export function CoverLettersView({ applications, onAdd, onSelect }: CoverLettersViewProps) {
  const letters = applications.filter((a) => a.ai_cover_letter);

  if (letters.length === 0) {
    return (
      <EmptyState
        title="No cover letters"
        hint="Generate one with AI from the Add Job modal."
        showAdd={false}
        onAdd={onAdd}
      />
    );
  }

  return (
    <div className="space-y-3">
      {letters.map((app) => (
        <CoverLetterCard key={app.id} app={app} onOpen={() => onSelect(app)} />
      ))}
    </div>
  );
}

function CoverLetterCard({ app, onOpen }: { app: JobApplication; onOpen: () => void }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (!app.ai_cover_letter) return;
    navigator.clipboard
      .writeText(app.ai_cover_letter)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => setCopied(false));
  }

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h2 className="font-semibold text-slate-900 text-sm">
          {app.position_title} · {app.company_name}
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
            {toTitle(app.status)}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="tap text-xs font-semibold text-indigo-700 hover:text-indigo-800"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>
      <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
        {app.ai_cover_letter}
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="tap mt-2 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
      >
        Open details
      </button>
    </Card>
  );
}
