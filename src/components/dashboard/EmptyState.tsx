import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  title: string;
  hint: string;
  showAdd: boolean;
  onAdd: () => void;
}

export function EmptyState({ title, hint, showAdd, onAdd }: EmptyStateProps) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-8 text-center h-full min-h-40 flex flex-col justify-center items-center">
      <p className="text-lg font-semibold text-slate-900 mb-1">{title}</p>
      <p className="text-sm text-slate-500 mb-4">{hint}</p>
      {showAdd && (
        <Button variant="primary" onClick={onAdd}>
          Add job
        </Button>
      )}
    </div>
  );
}
