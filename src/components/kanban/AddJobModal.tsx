"use client";

import { useState } from "react";
import type { JobStatus } from "@/types/database";
import { JOB_STATUSES } from "@/types/database";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { errorClass, inputClass, labelClass } from "@/components/ui/field";
import { toTitle } from "@/lib/date-utils";

export interface NewJobInput {
  company_name: string;
  position_title: string;
  status: JobStatus;
  job_description: string | null;
  ai_cover_letter: string | null;
  deadline: string | null;
}

interface AddJobModalProps {
  open: boolean;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: NewJobInput) => void;
}

const aiButtonClass = "mt-2 w-full";

export function AddJobModal({ open, saving, serverError, onClose, onSubmit }: AddJobModalProps) {
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState<JobStatus>("wishlist");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [quickPaste, setQuickPaste] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState(false);
  const [errors, setErrors] = useState<{ company?: string; position?: string }>({});

  if (!open) return null;

  async function handleExtract() {
    if (quickPaste.trim().length < 20) {
      setExtractError("Paste raw job text first (min 20 characters)");
      return;
    }
    setExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch("/api/extract-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: quickPaste.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "AI extraction failed");

      if (data.company_name) setCompany(data.company_name);
      if (data.position_title) setPosition(data.position_title);
      if (data.job_description) setDescription(data.job_description);
      setErrors({});
      setExtracted(true);
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "AI extraction failed");
    } finally {
      setExtracting(false);
    }
  }

  async function handleGenerate() {
    if (description.trim().length < 20) {
      setAiError("Add a job description first (min 20 characters)");
      return;
    }
    setGenerating(true);
    setAiError(null);
    try {
      const res = await fetch("/api/generate-cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "AI generation failed");

      if (data.company_name && !company.trim()) setCompany(data.company_name);
      if (data.position_title && !position.trim()) setPosition(data.position_title);
      if (data.cover_letter) {
        setCoverLetter(data.cover_letter);
      } else {
        setAiError("AI returned an empty cover letter, try again");
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI generation failed");
    } finally {
      setGenerating(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!company.trim()) nextErrors.company = "Company is required";
    if (!position.trim()) nextErrors.position = "Position is required";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      company_name: company.trim(),
      position_title: position.trim(),
      status,
      job_description: description.trim() ? description.trim() : null,
      ai_cover_letter: coverLetter,
      deadline: deadline ? new Date(deadline).toISOString() : null,
    });
  }

  return (
    <Modal
      title="Add job"
      ariaLabel="Add job application"
      onClose={onClose}
      initialFocus="#add-job-company"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
          <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3">
            <label htmlFor="add-job-quickpaste" className={labelClass}>
              Quick paste
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Dump raw text from LinkedIn or Jobstreet. AI fills the fields below.
            </p>
            <textarea
              id="add-job-quickpaste"
              value={quickPaste}
              onChange={(e) => {
                setQuickPaste(e.target.value);
                setExtracted(false);
              }}
              placeholder="Paste raw job posting text here..."
              rows={3}
              className={`${inputClass} resize-y`}
            />
            <Button
              type="button"
              variant="dark"
              onClick={handleExtract}
              disabled={extracting || saving}
              className={aiButtonClass}
            >
              {extracting ? "Extracting..." : extracted ? "Extracted, review below" : "Smart extract"}
            </Button>
            {extractError && (
              <p role="alert" className={errorClass}>
                {extractError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="add-job-company" className={labelClass}>
              Company <span className="text-rose-600">*</span>
            </label>
            <input
              id="add-job-company"
              name="company"
              type="text"
              autoComplete="organization"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Corp"
              className={inputClass}
            />
            {errors.company && (
              <p role="alert" className={errorClass}>
                {errors.company}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="add-job-position" className={labelClass}>
              Position <span className="text-rose-600">*</span>
            </label>
            <input
              id="add-job-position"
              name="position"
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Frontend intern"
              className={inputClass}
            />
            {errors.position && (
              <p role="alert" className={errorClass}>
                {errors.position}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="add-job-status" className={labelClass}>
              Status
            </label>
            <select
              id="add-job-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as JobStatus)}
              className={inputClass}
            >
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {toTitle(s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-job-deadline" className={labelClass}>
              Application deadline
            </label>
            <input
              id="add-job-deadline"
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={`tnum ${inputClass}`}
            />
            <p className="text-xs text-slate-500 mt-1">
              Optional. We email you 3 days before, 1 day before, and on the day it closes.
            </p>
          </div>

          <div>
            <label htmlFor="add-job-description" className={labelClass}>
              Job description
            </label>
            <textarea
              id="add-job-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the job posting here..."
              rows={4}
              className={`${inputClass} resize-y leading-relaxed`}
            />
            <Button
              type="button"
              variant="subtle"
              onClick={handleGenerate}
              disabled={generating || saving}
              className={aiButtonClass}
            >
              {generating ? "Generating..." : "Generate cover letter with AI"}
            </Button>
            {aiError && (
              <p role="alert" className={errorClass}>
                {aiError}
              </p>
            )}
          </div>

          {coverLetter && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold text-slate-900">AI cover letter</p>
                <button
                  type="button"
                  onClick={() => setCoverLetter(null)}
                  className="tap text-xs font-medium text-slate-600 underline hover:text-slate-900"
                >
                  Discard
                </button>
              </div>
              <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                {coverLetter}
              </p>
            </div>
          )}

          {serverError && (
            <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-2 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}
        </div>

        <div className="shrink-0 flex flex-wrap gap-2 px-6 py-4 border-t border-slate-100">
          <Button type="submit" disabled={saving} className="flex-1 min-w-32">
            {saving ? "Saving..." : "Save job"}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving} className="flex-1 min-w-32">
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
