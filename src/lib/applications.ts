import type { JobApplication } from "@/types/database";

/** Interviews sorted by date first, then most recently updated. */
export function upcomingInterviews(applications: JobApplication[], limit = 5): JobApplication[] {
  return applications
    .filter((a) => a.status === "interview")
    .sort((a, b) => {
      if (a.interview_date && b.interview_date) {
        return a.interview_date.localeCompare(b.interview_date);
      }
      if (a.interview_date) return -1;
      if (b.interview_date) return 1;
      return b.updated_at.localeCompare(a.updated_at);
    })
    .slice(0, limit);
}
