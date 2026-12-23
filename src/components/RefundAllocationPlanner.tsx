/**
 * RefundAllocationPlanner — Interactive slider allocation with validation.
 */

import { useState, useMemo } from "react";
import { Card, CardSection, CardFooter } from "./ui/Card";
import { SliderInput } from "./ui/SliderInput";
import { StackedBar } from "./ui/StackedBar";
import { formatCents, centsToDollars } from "../lib/format";
import {
  type RefundAllocation,
  ALLOCATION_CATEGORIES,
  ALLOCATION_LABELS,
  ALLOCATION_ICONS,
  validateAllocation,
  clampAllocationForCategory,
  applyPresetAllocation,
  emptyAllocation,
} from "../lib/refundCalculator";

interface RefundAllocationPlannerProps {
  /** Expected refund check in cents. */
  expectedRefundCheck: number;
  /** Off-campus housing amount in cents (for auto-rent preset). */
  offCampusHousingCents?: number;
  /** Current allocation (controlled). */
  allocation?: RefundAllocation;
  /** Called when allocation changes. */
  onAllocationChange?: (allocation: RefundAllocation) => void;
  /** Whether to cap sliders at remaining balance. */
  capEnabled?: boolean;
}

const ICON_MAP: Record<string, string> = {
  home: "🏠",
  "book-open": "📚",
  shield: "🛡️",
  "trending-up": "📈",
};

export function RefundAllocationPlanner({
  expectedRefundCheck,
  offCampusHousingCents = 0,
  allocation: controlledAllocation,
  onAllocationChange,
  capEnabled = true,
}: RefundAllocationPlannerProps) {
  const isControlled = controlledAllocation !== undefined;
  const initialAllocation = useMemo(() => {
    if (expectedRefundCheck <= 0) return emptyAllocation();
    if (isControlled) return controlledAllocation;
    // Auto-apply "autoRent" preset on first render if off-campus housing exists
    if (offCampusHousingCents > 0) {
      return applyPresetAllocation(expectedRefundCheck, "autoRent", offCampusHousingCents);
    }
    return emptyAllocation();
  }, []); // Only compute once

  const [internalAllocation, setInternalAllocation] = useState<RefundAllocation>(initialAllocation);

  const currentAllocation = isControlled ? controlledAllocation : internalAllocation;

  const validation = useMemo(
    () => validateAllocation(currentAllocation, expectedRefundCheck),
    [currentAllocation, expectedRefundCheck]
  );

  const handleCategoryChange = (category: keyof RefundAllocation, newValueCents: number) => {
    const nextAllocation = clampAllocationForCategory(
      currentAllocation,
      category,
      newValueCents,
      expectedRefundCheck,
      capEnabled
    );

    if (isControlled) {
      onAllocationChange?.(nextAllocation);
    } else {
      setInternalAllocation(nextAllocation);
    }
  };

  const handlePresetApply = (preset: "even" | "rentHeavy" | "savingsFirst" | "autoRent") => {
    const nextAllocation = applyPresetAllocation(expectedRefundCheck, preset, offCampusHousingCents);
    if (isControlled) {
      onAllocationChange?.(nextAllocation);
    } else {
      setInternalAllocation(nextAllocation);
    }
  };

  const handleClear = () => {
    const nextAllocation = emptyAllocation();
    if (isControlled) {
      onAllocationChange?.(nextAllocation);
    } else {
      setInternalAllocation(nextAllocation);
    }
  };

  const handleCapToggle = () => {
    // Cap toggle is informational; actual clamping happens in handleCategoryChange
    // This could be extended to re-balance existing allocations
  };

  // Empty state
  if (expectedRefundCheck <= 0) {
    return (
      <Card title="Refund Allocation Planner" subtitle="No refund expected — nothing to allocate" className="bg-slate-50 border-slate-200">
        <div className="text-center py-8">
          <div className="text-4xl mb-3" aria-hidden="true">📭</div>
          <h3 className="text-lg font-medium text-slate-900 mb-1">No Refund Available</h3>
          <p className="text-slate-500">
            Your financial aid doesn't exceed your direct school charges, so there's no refund check to allocate.
            {validation.remainingBalance < 0 && (
              <span className="text-rose-600 font-medium ml-1">({formatCents(Math.abs(validation.remainingBalance))} over-allocated)</span>
            )}
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Refund Allocation Planner" subtitle={`Distribute your ${formatCents(expectedRefundCheck)} refund check`}>
      {/* Validation Banner */}
      <div
        className={`mb-6 p-4 rounded-lg border flex items-center justify-between gap-4 ${
          validation.isOverAllocated
            ? "bg-rose-50 border-rose-200 text-rose-800"
            : validation.isFullyAllocated
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-sky-50 border-sky-200 text-sky-800"
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">
            {validation.isOverAllocated ? "⚠️" : validation.isFullyAllocated ? "✅" : "💡"}
          </span>
          <div>
            <p className="font-medium">
              {validation.isOverAllocated
                ? `Over-allocated by ${formatCents(Math.abs(validation.remainingBalance))}`
                : validation.isFullyAllocated
                ? "Fully allocated — perfect!"
                : `${formatCents(validation.remainingBalance)} remaining to allocate`}
            </p>
            <p className="text-sm opacity-80">
              Refund: {formatCents(expectedRefundCheck)} • Allocated: {formatCents(validation.totalAllocated)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={capEnabled}
              onChange={handleCapToggle}
              className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
            />
            Cap sliders at remaining balance
          </label>
        </div>
      </div>

      {/* Stacked Bar Visualization */}
      <CardSection title="Visual Breakdown">
        <StackedBar allocations={currentAllocation} total={expectedRefundCheck} height={36} />
      </CardSection>

      {/* Sliders */}
      <CardSection title="Adjust Allocation">
        <div className="space-y-5">
          {ALLOCATION_CATEGORIES.map((cat) => (
            <SliderInput
              key={cat}
              label={ALLOCATION_LABELS[cat]}
              icon={ICON_MAP[ALLOCATION_ICONS[cat]] ?? ""}
              valueCents={currentAllocation[cat]}
              onChangeCents={(c) => handleCategoryChange(cat, c)}
              {...(capEnabled ? { maxCents: expectedRefundCheck } : {})}
              stepCents={100}
              showValue
              helperText={`${validation.percentages[cat]}% of refund`}
            />
          ))}
        </div>
      </CardSection>

      {/* Quick Actions */}
      <CardFooter divided={false}>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handlePresetApply("autoRent")}
            disabled={offCampusHousingCents === 0}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            🏠 Auto-Fill Rent ({offCampusHousingCents > 0 ? formatCents(offCampusHousingCents) : "N/A"})
          </button>
          <button
            type="button"
            onClick={() => handlePresetApply("even")}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            ⚖️ Split Evenly
          </button>
          <button
            type="button"
            onClick={() => handlePresetApply("rentHeavy")}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            🏠 Rent Heavy (50/20/20/10)
          </button>
          <button
            type="button"
            onClick={() => handlePresetApply("savingsFirst")}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            🛡️ Savings First
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 text-sm font-medium text-rose-700 bg-white border border-rose-300 rounded-lg hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            🗑️ Clear All
          </button>
        </div>
      </CardFooter>

      {/* Detailed Summary Table */}
      <CardSection title="Allocation Summary">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="pb-2">Category</th>
                <th className="pb-2 text-right">Amount</th>
                <th className="pb-2 text-right">% of Refund</th>
                <th className="pb-2 text-right">Dollars</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ALLOCATION_CATEGORIES.map((cat) => (
                <tr key={cat} className="hover:bg-slate-50">
                  <td className="py-2 font-medium text-slate-900 flex items-center gap-2">
                    <span className="text-lg">{ICON_MAP[ALLOCATION_ICONS[cat]]}</span>
                    {ALLOCATION_LABELS[cat]}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums font-semibold">
                    {formatCents(currentAllocation[cat])}
                  </td>
                  <td className="py-2 text-right text-slate-600">
                    {validation.percentages[cat]}%
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-500">
                    ${centsToDollars(currentAllocation[cat]).toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr className="font-semibold border-t-2 border-slate-200">
                <td className="py-2">Total Allocated</td>
                <td className="py-2 text-right font-mono tabular-nums">{formatCents(validation.totalAllocated)}</td>
                <td className="py-2 text-right">
                  {Object.values(validation.percentages).reduce((a, b) => a + b, 0)}%
                </td>
                <td className="py-2 text-right font-mono tabular-nums">${centsToDollars(validation.totalAllocated).toLocaleString()}</td>
              </tr>
              <tr className={validation.isOverAllocated ? "text-rose-600" : validation.isFullyAllocated ? "text-emerald-600" : "text-sky-600"}>
                <td className="py-2">Remaining</td>
                <td className="py-2 text-right font-mono tabular-nums">{formatCents(validation.remainingBalance)}</td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right font-mono tabular-nums">${centsToDollars(validation.remainingBalance).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardSection>
    </Card>
  );
}