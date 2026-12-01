"use client";

import { useEffect, useState } from "react";

interface ConfirmButtonProps {
  onConfirm: () => void;
  label: string;
  confirmLabel?: string;
  busyLabel?: string;
  className?: string;
  disabled?: boolean;
}

/** Two-step destructive action. Reverts to the idle label after four seconds. */
export function ConfirmButton({
  onConfirm,
  label,
  confirmLabel = "Confirm?",
  busyLabel,
  className = "",
  disabled = false,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={armed ? confirmLabel : label}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
      className={className}
    >
      {disabled && busyLabel ? busyLabel : armed ? confirmLabel : label}
    </button>
  );
}
