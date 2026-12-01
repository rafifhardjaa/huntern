import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export function Card({ hoverable = false, className = "", ...props }: CardProps) {
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 ${
        hoverable ? "hover:border-slate-300 transition-colors" : ""
      } ${className}`}
      {...props}
    />
  );
}
