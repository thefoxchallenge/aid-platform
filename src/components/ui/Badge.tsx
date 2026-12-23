/**
 * Badge — Small status/label indicators.
 */

import { type HTMLAttributes } from "react";

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "outline"
  | "outline-success"
  | "outline-warning"
  | "outline-danger"
  | "outline-info";

type BadgeSize = "sm" | "md" | "lg";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  /** Show dot indicator before text. */
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-indigo-100 text-indigo-800",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-rose-100 text-rose-800",
  info: "bg-sky-100 text-sky-800",
  neutral: "bg-slate-100 text-slate-700",
  outline: "border border-slate-300 text-slate-700 bg-transparent",
  "outline-success": "border border-emerald-300 text-emerald-700 bg-transparent",
  "outline-warning": "border border-amber-300 text-amber-700 bg-transparent",
  "outline-danger": "border border-rose-300 text-rose-700 bg-transparent",
  "outline-info": "border border-sky-300 text-sky-700 bg-transparent",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-sm",
  lg: "px-3 py-1.5 text-base",
};

export function Badge({ variant = "default", size = "md", dot = false, className = "", children, ...props }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 font-medium rounded-full
        ${variantClasses[variant]} ${sizeClasses[size]}
        ${className}
      `}
      {...props}
    >
      {dot && (
        <span
          className={`
            w-1.5 h-1.5 rounded-full flex-shrink-0
            ${variant === "success" || variant === "outline-success" ? "bg-emerald-500" : ""}
            ${variant === "warning" || variant === "outline-warning" ? "bg-amber-500" : ""}
            ${variant === "danger" || variant === "outline-danger" ? "bg-rose-500" : ""}
            ${variant === "info" || variant === "outline-info" ? "bg-sky-500" : ""}
            ${variant === "neutral" ? "bg-slate-500" : ""}
            ${variant === "default" || variant === "outline" ? "bg-indigo-500" : ""}
          `}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

/** StatusBadge — specialized for aid status. */
export function StatusBadge({ status }: { status: "refund" | "balanced" | "out-of-pocket" }) {
  const config = {
    refund: { variant: "success" as const, label: "Refund Expected", icon: "↗" },
    balanced: { variant: "info" as const, label: "Balanced", icon: "=" },
    "out-of-pocket": { variant: "danger" as const, label: "Out-of-Pocket", icon: "↘" },
  }[status];

  return (
    <Badge variant={config.variant} dot size="md">
      <span className="flex items-center gap-1">{config.icon} {config.label}</span>
    </Badge>
  );
}