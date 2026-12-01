import type { JobApplication } from "@/types/database";
import { formatDateTime } from "@/lib/date-utils";
import { upcomingInterviews } from "@/lib/applications";

interface InterviewsCardProps {
  applications: JobApplication[];
  onSelectJob?: (application: JobApplication) => void;
}

export function InterviewsCard({ applications, onSelectJob }: InterviewsCardProps) {
  const interviews = upcomingInterviews(applications);

  return (
    <section
      aria-label="Upcoming interviews"
      className="bg-white rounded-xl border border-slate-200 h-full flex flex-col"
    >
      <header className="p-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">Upcoming interviews</h2>
        <p className="tnum text-xs text-slate-500 mt-0.5">{interviews.length} scheduled</p>
      </header>
      <div className="p-4 space-y-3 flex-1">
        {interviews.length === 0 ? (
          <p className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg p-4 text-center bg-slate-50">
            No interviews yet. Move a card to Interview.
          </p>
        ) : (
          interviews.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={onSelectJob ? () => onSelectJob(app) : undefined}
              disabled={!onSelectJob}
              aria-label={onSelectJob ? `Open details for ${app.position_title}` : undefined}
              className="w-full text-left rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-300 hover:bg-slate-50 transition-colors disabled:cursor-default disabled:hover:border-slate-200 disabled:hover:bg-white"
            >
              <h3 className="font-semibold text-slate-900 text-sm">{app.position_title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{app.company_name}</p>
              {app.interview_date ? (
                <p className="tnum inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  {formatDateTime(app.interview_date)}
                </p>
              ) : (
                <p className="tnum inline-block mt-2 text-xs text-slate-500">
                  No date set. Open to add one.
                </p>
              )}
            </button>
          ))
        )}
      </div>
    </section>
  );
}
