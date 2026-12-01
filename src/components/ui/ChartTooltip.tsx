"use client";

interface ChartTooltipProps {
  active?: boolean;
  payload?: { name?: string; value?: number | string }[];
  label?: string;
  format?: (value: number, name: string) => string;
}

export function ChartTooltip({ active, payload, label, format }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0];
  const name = label ?? point.name ?? "";
  const raw = Number(point.value ?? 0);
  const value = format ? format(raw, name) : point.value;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-lg">
      <p className="tnum text-xs font-semibold text-slate-900">
        {name}: {value}
      </p>
    </div>
  );
}
