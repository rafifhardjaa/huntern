export function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen bg-slate-50" aria-busy="true" aria-label="Loading dashboard">
      <div className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white" />
      <div className="flex-1 p-4 md:p-6 space-y-4">
        <div className="h-16 rounded-xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 h-96 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 h-56 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 xl:col-span-8 h-96 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="col-span-12 xl:col-span-4 h-96 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
