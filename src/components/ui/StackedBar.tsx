/**
 * StackedBar — Horizontal stacked bar chart for allocation visualization.
 */

import { type AllocationCategory, ALLOCATION_CATEGORIES, ALLOCATION_LABELS } from "../../lib/refundCalculator";
import { centsToDollars, safePercent } from "../../lib/format";

interface StackedBarProps {
  /** Allocation values in cents. */
  allocations: Record<AllocationCategory, number>;
  /** Total available (refund check) in cents. */
  total: number;
  /** Height of the bar in pixels. */
  height?: number;
  /** Show percentage labels on segments. */
  showLabels?: boolean;
  /** Minimum segment width (px) to show label. */
  minLabelWidth?: number;
  /** Rounded corners. */
  rounded?: boolean;
  /** ClassName for container. */
  className?: string;
}

const CATEGORY_COLORS: Record<AllocationCategory, string> = {
  rent: "#3b82f6", // blue-500
  textbooks: "#8b5cf6", // violet-500
  emergencySavings: "#10b981", // emerald-500
  investing: "#f59e0b", // amber-500
};

const CATEGORY_COLORS_LIGHT: Record<AllocationCategory, string> = {
  rent: "#dbeafe", // blue-100
  textbooks: "#ede9fe", // violet-100
  emergencySavings: "#d1fae5", // emerald-100
  investing: "#fef3c7", // amber-100
};

export function StackedBar({
  allocations,
  total,
  height = 28,
  showLabels = true,
  minLabelWidth = 60,
  rounded = true,
  className = "",
}: StackedBarProps) {
  const segments = ALLOCATION_CATEGORIES.map((cat) => ({
    category: cat,
    value: allocations[cat] || 0,
    percent: safePercent(allocations[cat] || 0, total),
    color: CATEGORY_COLORS[cat],
    colorLight: CATEGORY_COLORS_LIGHT[cat],
    label: ALLOCATION_LABELS[cat],
  }));

  const allocatedTotal = segments.reduce((sum, s) => sum + s.value, 0);
  const unallocated = Math.max(0, total - allocatedTotal);
  const unallocatedPercent = safePercent(unallocated, total);

  const allSegments = [
    ...segments.filter((s) => s.value > 0),
    ...(unallocated > 0
      ? [
          {
            category: "unallocated" as const,
            value: unallocated,
            percent: unallocatedPercent,
            color: "#e5e7eb", // slate-200
            colorLight: "#f3f4f6", // slate-100
            label: "Unallocated",
          },
        ]
      : []),
  ];

  if (total === 0 || allSegments.length === 0) {
    return (
      <div className={`w-full h-${height / 4} rounded-full bg-slate-100 ${className}`} role="img" aria-label="No allocation data" />
    );
  }

  return (
    <div className={`w-full ${className}`} role="img" aria-label={`Allocation breakdown: ${segments.map(s => `${s.label} ${s.percent}%`).join(", ")}`}>
      <div
        className={`
          relative h-${height / 4} w-full
          ${rounded ? "rounded-full" : "rounded-lg"}
          overflow-hidden bg-slate-100
        `}
        style={{ height: `${height}px` }}
      >
        {allSegments.map((segment, index) => {
          const widthPercent = (segment.value / total) * 100;
          const showLabel = showLabels && widthPercent * (height / 100) > minLabelWidth / 100; // rough heuristic

          return (
            <div
              key={`${segment.category}-${index}`}
              className="absolute top-0 bottom-0 flex items-center justify-center transition-all duration-300"
              style={{
                left: `${allSegments.slice(0, index).reduce((sum, s) => sum + (s.value / total) * 100, 0)}%`,
                width: `${widthPercent}%`,
                backgroundColor: segment.color,
              }}
            >
              {showLabel && (
                <span
                  className="text-xs font-semibold text-white drop-shadow-sm px-2 py-0.5 rounded whitespace-nowrap truncate"
                  style={{ maxWidth: "100%" }}
                >
                  {segment.label} {segment.percent}%
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 mt-3" role="list" aria-label="Allocation legend">
        {segments.filter((s) => s.value > 0).map((segment) => (
          <div key={segment.category} className="flex items-center gap-1.5" role="listitem">
            <span
              className="w-3 h-3 rounded"
              style={{ backgroundColor: segment.color }}
              aria-hidden="true"
            />
            <span className="text-xs text-slate-600">{segment.label}</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              ${centsToDollars(segment.value).toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">({segment.percent}%)</span>
          </div>
        ))}
        {unallocated > 0 && (
          <div className="flex items-center gap-1.5" role="listitem">
            <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300" aria-hidden="true" />
            <span className="text-xs text-slate-500">Unallocated</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">${centsToDollars(unallocated).toLocaleString()}</span>
            <span className="text-xs text-slate-400">({unallocatedPercent}%)</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** MiniStackedBar — compact version for summary cards. */
interface MiniStackedBarProps {
  allocations: Record<AllocationCategory, number>;
  total: number;
  height?: number;
  className?: string;
}

export function MiniStackedBar({ allocations, total, height = 16, className = "" }: MiniStackedBarProps) {
  const segments = ALLOCATION_CATEGORIES.map((cat) => ({
    value: allocations[cat] || 0,
    color: CATEGORY_COLORS[cat],
  }));

  const allocatedTotal = segments.reduce((sum, s) => sum + s.value, 0);
  const unallocated = Math.max(0, total - allocatedTotal);

  if (total === 0) {
    return <div className={`h-${height / 4} w-full rounded-full bg-slate-100 ${className}`} />;
  }

  const allSegments = [
    ...segments.filter((s) => s.value > 0),
    ...(unallocated > 0 ? [{ value: unallocated, color: "#e5e7eb" }] : []),
  ];

  return (
    <div className={`w-full h-${height / 4} rounded-full overflow-hidden bg-slate-100 ${className}`} style={{ height: `${height}px` }} role="img" aria-label="Allocation overview">
      {allSegments.map((segment, index) => (
        <div
          key={index}
          className="h-full float-left transition-all duration-300"
          style={{
            width: `${(segment.value / total) * 100}%`,
            backgroundColor: segment.color,
          }}
        />
      ))}
    </div>
  );
}