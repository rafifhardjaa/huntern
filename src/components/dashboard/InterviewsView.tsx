import type { JobApplication } from "@/types/database";
import { deadlineUrgency, formatDate, formatDateTime, formatRelativeDeadline } from "@/lib/date-utils";
import { EmptyState } from "@/components/dashboard/EmptyState";

interface InterviewsViewProps {
  interviews: JobApplication[];
  onAdd: () => void;
  onSelect: (application: JobApplication) => void;
}

export function InterviewsView({ interviews, onAdd, onSelect }: InterviewsViewProps) {
  if (interviews.length === 0) {
    return (
      <EmptyState
        title="No interviews"
        hint="Move a card to the Interview column to track it here."
        showAdd={false}
        onAdd={onAdd}
      />
    );
  }

  return (
    <div className="space-y-3">
      {interviews.map((app) => (
        <button
          key={app.id}
          type="button"
          onClick={() => onSelect(app)}
          className="w-full text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-300 hover:shadow-sm active:scale-[0.99] transition motion-reduce:transition-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">{app.position_title}</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {app.interview_date ? (
                <span className="tnum text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  Interview {formatDateTime(app.interview_date)}
                </span>
              ) : (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  No interview date
                </span>
              )}
              {app.deadline && (
                <span
                  className={`tnum text-xs font-semibold px-2 py-0.5 rounded-full ${
                    deadlineUrgency(app.deadline) === "danger"
                      ? "bg-rose-50 text-rose-700"
                      : deadlineUrgency(app.deadline) === "warning"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  Deadline {formatRelativeDeadline(app.deadline)}
                </span>
              )}
              <span className="tnum text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Updated {formatDate(app.updated_at)}
              </span>
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-1">{app.company_name}</p>
          {app.job_description && (
            <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
              {app.job_description}
            </p>
          )}
        </button>
      ))}
    </div>
  );
}
