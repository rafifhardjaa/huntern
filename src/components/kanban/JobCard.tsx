import { useDraggable } from "@dnd-kit/core";
import type { JobApplication, JobStatus } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { deadlineUrgency, formatRelativeDeadline } from "@/lib/date-utils";

interface JobCardProps {
  application: JobApplication;
  overlay?: boolean;
  onSelect?: (application: JobApplication) => void;
}

export function JobCard({ application, overlay = false, onSelect }: JobCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: application.id,
    data: { status: application.status },
  });

  const showDeadline =
    application.deadline && !["offered", "rejected"].includes(application.status);

  return (
    <Card
      hoverable={!overlay}
      className={`p-4 select-none ${isDragging ? "opacity-40" : ""} ${
        overlay ? "shadow-lg" : ""
      }`}
    >
      {/* Drag handle. dnd-kit owns the role/tab index and keyboard drag keys,
          so no nested interactive elements live in here. */}
      <div
        ref={overlay ? undefined : setNodeRef}
        {...(overlay ? {} : listeners)}
        {...(overlay ? {} : attributes)}
        aria-label={`${application.position_title} at ${application.company_name}. Drag to move between stages.`}
        className={overlay ? "" : "cursor-grab active:cursor-grabbing"}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-slate-900 text-sm">{application.position_title}</h3>
          <Badge tone={application.status}>{application.status}</Badge>
        </div>
        <p className="text-xs text-slate-500 mb-2">{application.company_name}</p>
        {showDeadline && (
          <p className="mb-2">
            <Badge tone={deadlineUrgency(application.deadline!)}>
              {formatRelativeDeadline(application.deadline!)}
            </Badge>
          </p>
        )}
      </div>
      {application.ai_cover_letter ? (
        <p className="text-xs line-clamp-2 text-slate-500">{application.ai_cover_letter}</p>
      ) : (
        <Badge tone="neutral">No cover letter</Badge>
      )}
      {!overlay && onSelect && (
        <button
          type="button"
          onClick={() => onSelect(application)}
          className="tap mt-2 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
        >
          Open details
        </button>
      )}
    </Card>
  );
}

export type { JobStatus };
