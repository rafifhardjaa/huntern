"use client";

import { useState } from "react";
import type { JobApplication } from "@/types/database";
import { toLocalInput } from "@/lib/date-utils";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { errorClass, inputClass, labelClass } from "@/components/ui/field";

interface InterviewDateModalProps {
  application: JobApplication;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSave: (id: string, interviewDate: string | null) => void;
}

export function InterviewDateModal({
  application,
  saving,
  serverError,
  onClose,
  onSave,
}: InterviewDateModalProps) {
  const [value, setValue] = useState(() => toLocalInput(application.interview_date));
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value) {
      setError("Pick a date and time, or skip for now");
      return;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      setError("Invalid date and time");
      return;
    }
    onSave(application.id, date.toISOString());
  }

  return (
    <Modal
      title="Schedule interview"
      ariaLabel={`Schedule interview for ${application.position_title}`}
      onClose={onClose}
      maxWidth="max-w-md"
      initialFocus="#interview-datetime"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
          <p className="text-sm font-semibold text-slate-900">
            {application.position_title} · {application.company_name}
          </p>
          <div>
            <label htmlFor="interview-datetime" className={labelClass}>
              Date and time
            </label>
            <input
              id="interview-datetime"
              type="datetime-local"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={`tnum ${inputClass}`}
            />
            {error && (
              <p role="alert" className={errorClass}>
                {error}
              </p>
            )}
          </div>
          {serverError && (
            <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-2 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}
        </div>

        <div className="shrink-0 flex flex-wrap gap-2 px-6 py-4 border-t border-slate-100">
          <Button type="submit" disabled={saving} className="flex-1 min-w-32">
            {saving ? "Saving..." : "Save date"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving} className="flex-1 min-w-32">
            Skip
          </Button>
        </div>
      </form>
    </Modal>
  );
}
