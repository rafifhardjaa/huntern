import type { JobApplication } from "@/types/database";

interface StatDef {
  label: string;
  value: number;
  focus?: boolean;
}

export function StatsGrid({
  applications,
  total,
}: {
  applications: JobApplication[];
  total: number;
}) {
  const count = (status: string) => applications.filter((a) => a.status === status).length;

  const stats: StatDef[] = [
    { label: "Total applications", value: total, focus: true },
    { label: "Applied", value: count("applied") },
    { label: "Interviews", value: count("interview") },
    { label: "Offers", value: count("offered") },
  ];

  return (
    <section aria-label="Application statistics" className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <article
          key={stat.label}
          className={`rounded-xl border p-4 ${
            stat.focus ? "bg-indigo-600 border-indigo-600" : "bg-white border-slate-200"
          }`}
        >
          <p className={`text-xs font-medium ${stat.focus ? "text-indigo-100" : "text-slate-500"}`}>
            {stat.label}
          </p>
          <p className={`tnum text-3xl font-bold leading-none mt-2 ${stat.focus ? "text-white" : "text-slate-900"}`}>
            {stat.value}
          </p>
        </article>
      ))}
    </section>
  );
}
