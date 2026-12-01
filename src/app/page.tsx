"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { JobApplication, JobStatus } from "@/types/database";
import { Sidebar, type DashboardView } from "@/components/dashboard/Sidebar";
import { Header } from "@/components/dashboard/Header";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { KanbanPreview } from "@/components/dashboard/KanbanPreview";
import { InterviewsCard } from "@/components/dashboard/InterviewsCard";
import { FilterBar, type SortOrder, type StatusFilter } from "@/components/dashboard/FilterBar";
import { formatDateTime, isExpiringSoon } from "@/lib/date-utils";
import { upcomingInterviews } from "@/lib/applications";
import { Analytics } from "@/components/dashboard/Analytics";
import { LinksWidget } from "@/components/dashboard/LinksWidget";
import { PollsView } from "@/components/dashboard/PollsView";
import { DocumentsView } from "@/components/dashboard/DocumentsView";
import { ExpensesView } from "@/components/dashboard/ExpensesView";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { InterviewsView } from "@/components/dashboard/InterviewsView";
import { CoverLettersView } from "@/components/dashboard/CoverLettersView";
import { SettingsView } from "@/components/dashboard/SettingsView";
import { Button } from "@/components/ui/Button";
import { InterviewDateModal } from "@/components/dashboard/InterviewDateModal";
import { AddJobModal, type NewJobInput } from "@/components/kanban/AddJobModal";
import { JobDetailModal, type JobPatch } from "@/components/kanban/JobDetailModal";

const VIEW_TITLES: Record<DashboardView, string> = {
  dashboard: "Dashboard",
  applications: "Applications",
  interviews: "Interviews",
  "cover-letters": "Cover letters",
  polls: "Offer polls",
  documents: "Documents",
  expenses: "Expenses",
  settings: "Settings",
};

const VIEW_SUBTITLES: Record<DashboardView, string> = {
  dashboard: "Track every application in one place.",
  applications: "Drag cards between stages.",
  interviews: "Your upcoming interview schedule.",
  "cover-letters": "AI-generated letters for each role.",
  polls: "Let others vote on your offers.",
  documents: "Transcripts, IDs, and certificates.",
  expenses: "Money spent on career growth.",
  settings: "Account and board overview.",
};

export default function Home() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dndError, setDndError] = useState<string | null>(null);
  const [migrationWarning, setMigrationWarning] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sidebar, setSidebar] = useState<"auto" | "open" | "closed">("auto");
  const [view, setView] = useState<DashboardView>("dashboard");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailSaving, setDetailSaving] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [pendingInterviewId, setPendingInterviewId] = useState<string | null>(null);
  const [interviewSaving, setInterviewSaving] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (!currentUser) {
          router.push("/login");
          return;
        }

        if (!cancelled) {
          setUserEmail(currentUser.email ?? null);
          setUserId(currentUser.id);
        }

        const { data, error: fetchError } = await supabase
          .from("job_applications")
          .select("*")
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;
        if (!cancelled) setApplications((data ?? []) as JobApplication[]);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to fetch applications");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const searchFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (a) =>
        a.company_name.toLowerCase().includes(q) ||
        a.position_title.toLowerCase().includes(q)
    );
  }, [applications, query]);

  const statusCounts = useMemo(() => {
    const counts = {
      wishlist: 0,
      applied: 0,
      interview: 0,
      offered: 0,
      rejected: 0,
    } as Record<JobStatus, number>;
    for (const app of searchFiltered) counts[app.status] += 1;
    return counts;
  }, [searchFiltered]);

  const expiringCount = useMemo(
    () =>
      searchFiltered.filter(
        (a) => isExpiringSoon(a.deadline, 7) && !["offered", "rejected"].includes(a.status)
      ).length,
    [searchFiltered]
  );

  const filtered = useMemo(() => {
    const list =
      statusFilter === "all"
        ? [...searchFiltered]
        : statusFilter === "expiring"
          ? searchFiltered.filter(
              (a) =>
                isExpiringSoon(a.deadline, 7) && !["offered", "rejected"].includes(a.status)
            )
          : searchFiltered.filter((a) => a.status === statusFilter);
    if (sort === "oldest") {
      list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    } else if (sort === "az") {
      list.sort((a, b) => a.position_title.localeCompare(b.position_title));
    } else {
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return list;
  }, [searchFiltered, statusFilter, sort]);

  const selectedApp = selectedId
    ? applications.find((a) => a.id === selectedId) ?? null
    : null;

  const interviewApps = useMemo(
    () => upcomingInterviews(applications, applications.length),
    [applications]
  );

  // The bell reflects every scheduled interview, independent of board filters.
  const notifications = useMemo(
    () =>
      upcomingInterviews(applications).map((a) => ({
        id: a.id,
        title: `${a.position_title} · ${a.company_name}`,
        subtitle: a.interview_date ? formatDateTime(a.interview_date) : "No date set",
      })),
    [applications]
  );

  const letterApps = useMemo(
    () => applications.filter((a) => a.ai_cover_letter),
    [applications]
  );

  function toggleSidebar() {
    const desktop = window.innerWidth >= 1024;
    setSidebar((prev) => {
      const effectiveOpen = desktop ? prev !== "closed" : prev === "open";
      if (effectiveOpen) return "closed";
      return desktop ? "auto" : "open";
    });
  }

  function handleNavigate(next: DashboardView) {
    setView(next);
    setSidebar((prev) => (prev === "open" ? "closed" : prev));
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  function handleAddJob() {
    setSaveError(null);
    setModalOpen(true);
  }

  async function handleCreateJob(input: NewJobInput) {
    setSaving(true);
    setSaveError(null);
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      if (!currentUser) {
        router.push("/login");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("job_applications")
        .insert({
          user_id: currentUser.id,
          company_name: input.company_name,
          position_title: input.position_title,
          status: input.status,
          job_description: input.job_description,
          ai_cover_letter: input.ai_cover_letter,
          deadline: input.deadline,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      setApplications((prev) => [data as JobApplication, ...prev]);
      setModalOpen(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save job");
    } finally {
      setSaving(false);
    }
  }

  async function persistJobUpdate(
    id: string,
    patch: Record<string, unknown>
  ): Promise<{ error: string | null; dateSkipped: boolean }> {
    const first = await supabase.from("job_applications").update(patch).eq("id", id);
    if (!first.error) return { error: null, dateSkipped: false };
    if (!/interview_date/i.test(first.error.message)) {
      return { error: first.error.message, dateSkipped: false };
    }
    const rest: Record<string, unknown> = { ...patch };
    delete rest.interview_date;
    const second = await supabase.from("job_applications").update(rest).eq("id", id);
    if (second.error) return { error: second.error.message, dateSkipped: false };
    return { error: null, dateSkipped: true };
  }

  async function handleStatusChange(id: string, status: JobStatus) {
    const previous = applications;
    setDndError(null);
    setApplications((prev) => prev.map((app) => (app.id === id ? { ...app, status } : app)));

    const { error: updateError } = await supabase
      .from("job_applications")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      setApplications(previous);
      setDndError(`Move failed: ${updateError.message}`);
    } else if (status === "interview") {
      setInterviewError(null);
      setPendingInterviewId(id);
    }
  }

  async function handleSaveInterviewDate(id: string, interviewDate: string | null) {
    const previous = applications;
    setInterviewSaving(true);
    setInterviewError(null);
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, interview_date: interviewDate } : app))
    );

    const { error: message, dateSkipped } = await persistJobUpdate(id, {
      interview_date: interviewDate,
    });

    setInterviewSaving(false);
    if (message) {
      setApplications(previous);
      setInterviewError(message);
    } else if (dateSkipped) {
      const prevDate = previous.find((a) => a.id === id)?.interview_date ?? null;
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, interview_date: prevDate } : app))
      );
      setMigrationWarning(true);
      setPendingInterviewId(null);
    } else {
      setPendingInterviewId(null);
    }
  }

  function handleSelectJob(app: JobApplication) {
    setDetailError(null);
    setSelectedId(app.id);
  }

  async function handleUpdateJob(id: string, patch: JobPatch) {
    const previous = applications;
    setDetailSaving(true);
    setDetailError(null);
    setApplications((prev) => prev.map((app) => (app.id === id ? { ...app, ...patch } : app)));

    const { error: message, dateSkipped } = await persistJobUpdate(id, { ...patch });

    setDetailSaving(false);
    if (message) {
      setApplications(previous);
      setDetailError(message);
    } else {
      if (dateSkipped) {
        const prevDate = previous.find((a) => a.id === id)?.interview_date ?? null;
        setApplications((prev) =>
          prev.map((app) => (app.id === id ? { ...app, interview_date: prevDate } : app))
        );
        setMigrationWarning(true);
      }
      setSelectedId(null);
    }
  }

  async function handleDeleteJob(id: string) {
    const previous = applications;
    setDetailSaving(true);
    setDetailError(null);
    setApplications((prev) => prev.filter((app) => app.id !== id));

    const { error: deleteError } = await supabase.from("job_applications").delete().eq("id", id);

    setDetailSaving(false);
    if (deleteError) {
      setApplications(previous);
      setDetailError(deleteError.message);
    } else {
      setSelectedId(null);
    }
  }

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <main id="main" className="w-full min-h-screen flex items-center justify-center bg-slate-50 p-8">
        <div className="text-center rounded-2xl bg-white border border-slate-200 shadow-lg p-8 max-w-md">
          <p className="text-xl font-semibold text-slate-900 mb-2">Something went wrong</p>
          <p className="text-sm text-rose-700 mb-6">{error}</p>
          <Button variant="dark" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      </main>
    );
  }

  const showFilter = view === "dashboard" || view === "applications" || view === "cover-letters";

  const subtitleCount =
    view === "dashboard" || view === "applications"
      ? `${filtered.length} of ${applications.length} applications`
      : view === "interviews"
        ? `${interviewApps.length} scheduled`
        : view === "cover-letters"
          ? `${letterApps.length} saved`
          : null;

  const board =
    filtered.length === 0 ? (
      <EmptyState
        title={applications.length > 0 ? "No matches" : "No applications yet"}
        hint={
          applications.length > 0
            ? "Try a different search or filter."
            : "Add your first job to start tracking."
        }
        showAdd={applications.length === 0}
        onAdd={handleAddJob}
      />
    ) : (
      <KanbanPreview
        applications={filtered}
        onStatusChange={handleStatusChange}
        onSelectJob={handleSelectJob}
      />
    );

  return (
    <div className="flex min-h-screen bg-slate-50 overflow-x-clip">
      <Sidebar
        userEmail={userEmail}
        active={view}
        mode={sidebar}
        onClose={() => setSidebar("closed")}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />
      <div
        aria-hidden="true"
        onClick={() => setSidebar("closed")}
        className={`fixed inset-0 z-30 bg-black/30 transition-opacity duration-300 ease-in-out motion-reduce:transition-none lg:hidden ${
          sidebar === "open" ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <div
        className={`flex-1 min-w-0 flex flex-col transition-[margin] duration-300 ease-in-out motion-reduce:transition-none ${
          sidebar === "closed" ? "" : "lg:ml-60"
        }`}
      >
        <Header
          query={query}
          onQueryChange={setQuery}
          userEmail={userEmail}
          sidebarOpen={sidebar !== "closed"}
          onToggleSidebar={toggleSidebar}
          onAddJob={handleAddJob}
          notifications={notifications}
          onOpenInterviews={() => setView("interviews")}
        />

        <main id="main" className="flex-1 p-4 md:p-6 xl:p-8 space-y-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              {VIEW_TITLES[view]}
            </h1>
            <p className="tnum text-sm text-slate-500 mt-1">
              {VIEW_SUBTITLES[view]}
              {subtitleCount ? ` · ${subtitleCount}` : ""}
            </p>
          </div>

          {dndError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex flex-wrap items-center justify-between gap-2"
            >
              <p className="text-sm font-medium text-rose-700">{dndError}</p>
              <button
                type="button"
                onClick={() => setDndError(null)}
                className="tap text-sm font-medium text-slate-600 underline hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {migrationWarning && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-2"
            >
              <p className="text-sm font-medium text-amber-800">
                Interview date not saved because the column is missing. Run this in the Supabase
                SQL editor: ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS
                interview_date TIMESTAMPTZ NULL;
              </p>
              <button
                type="button"
                onClick={() => setMigrationWarning(false)}
                className="tap text-sm font-medium text-slate-600 underline hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {showFilter && (
            <FilterBar
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              sort={sort}
              onSortChange={setSort}
              counts={statusCounts}
              total={searchFiltered.length}
              expiringCount={expiringCount}
            />
          )}

          {view === "dashboard" && (
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-12">
                <StatsGrid applications={applications} total={applications.length} />
              </div>
              <div className="col-span-12">
                <Analytics applications={filtered} />
              </div>
              <div className="col-span-12">
                <LinksWidget userId={userId} />
              </div>
              <div id="kanban-board" className="col-span-12 xl:col-span-8 scroll-mt-24">
                {board}
              </div>
              <div className="col-span-12 xl:col-span-4">
                <InterviewsCard applications={applications} onSelectJob={handleSelectJob} />
              </div>
            </div>
          )}

          {view === "applications" && (
            <div id="kanban-board" className="scroll-mt-24">
              {board}
            </div>
          )}

          {view === "interviews" && (
            <InterviewsView
              interviews={interviewApps}
              onAdd={handleAddJob}
              onSelect={handleSelectJob}
            />
          )}

          {view === "cover-letters" && (
            <CoverLettersView
              applications={applications}
              onAdd={handleAddJob}
              onSelect={handleSelectJob}
            />
          )}

          {view === "polls" && (
            <PollsView
              userId={userId}
              offeredJobs={applications.filter((a) => a.status === "offered")}
            />
          )}

          {view === "documents" && <DocumentsView userId={userId} />}

          {view === "expenses" && <ExpensesView userId={userId} />}

          {view === "settings" && (
            <SettingsView
              userEmail={userEmail}
              userId={userId}
              applications={applications}
              statusCounts={statusCounts}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {modalOpen && (
        <AddJobModal
          open={modalOpen}
          saving={saving}
          serverError={saveError}
          onClose={() => setModalOpen(false)}
          onSubmit={handleCreateJob}
        />
      )}

      {selectedApp && (
        <JobDetailModal
          key={selectedApp.id}
          application={selectedApp}
          userId={userId}
          saving={detailSaving}
          serverError={detailError}
          onClose={() => setSelectedId(null)}
          onSave={handleUpdateJob}
          onDelete={handleDeleteJob}
        />
      )}

      {pendingInterviewId &&
        (() => {
          const pendingApp = applications.find((a) => a.id === pendingInterviewId);
          return pendingApp ? (
            <InterviewDateModal
              application={pendingApp}
              saving={interviewSaving}
              serverError={interviewError}
              onClose={() => setPendingInterviewId(null)}
              onSave={handleSaveInterviewDate}
            />
          ) : null;
        })()}
    </div>
  );
}
