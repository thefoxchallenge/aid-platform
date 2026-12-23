/**
 * SummaryBanner — Hero card showing refund vs out-of-pocket + waterfall breakdown.
 */

import { Card, CardSection, CardFooter } from "./ui/Card";
import { StatusBadge } from "./ui/Badge";
import { MiniStackedBar } from "./ui/StackedBar";
import { formatCents } from "../lib/format";
import type { AidSummaryResult, AidStatus } from "../lib/refundCalculator";

interface SummaryBannerProps {
  result: AidSummaryResult;
}

const statusConfig: Record<AidStatus, { bg: string; border: string; icon: string; title: string }> = {
  refund: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: "💰",
    title: "Expected Refund Check",
  },
  balanced: {
    bg: "bg-sky-50",
    border: "border-sky-200",
    icon: "⚖️",
    title: "Balanced — No Refund, No Balance Due",
  },
  "out-of-pocket": {
    bg: "bg-rose-50",
    border: "border-rose-200",
    icon: "💸",
    title: "Net Out-of-Pocket Due to School",
  },
};

export function SummaryBanner({ result }: SummaryBannerProps) {
  const config = statusConfig[result.status];
  const isRefund = result.status === "refund";
  const isOutOfPocket = result.status === "out-of-pocket";
  const primaryAmount = isRefund ? result.expectedRefundCheck : result.netOutOfPocketBilled;
  const primaryLabel = isRefund ? "Refund Check" : "Amount Due to School";

  return (
    <Card
      className={`${config.bg} border-2 ${config.border} ${isRefund ? "shadow-emerald-100" : isOutOfPocket ? "shadow-rose-100" : "shadow-sky-100"}`}
      padding="lg"
    >
      {/* Primary Status */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden="true">{config.icon}</span>
            <h2 className={`${isOutOfPocket ? "text-rose-900" : isRefund ? "text-emerald-900" : "text-sky-900"} font-bold text-xl`}>
              {config.title}
            </h2>
          </div>
          <StatusBadge status={result.status} />
        </div>

        <div className="text-4xl font-bold tabular-nums font-mono" style={{ color: isOutOfPocket ? "#be123c" : isRefund ? "#065f46" : "#0369a1" }}>
          {formatCents(primaryAmount)}
        </div>
        <p className="mt-1 text-sm text-slate-600">{primaryLabel}</p>

        {/* Secondary metric for refund scenario */}
        {isRefund && result.netOutOfPocketTotalCoa > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-200/50">
            <p className="text-sm text-slate-600">
              True affordability gap (including off-campus housing):{" "}
              <span className="font-semibold text-amber-700">{formatCents(result.netOutOfPocketTotalCoa)}</span>
            </p>
          </div>
        )}
      </div>

      {/* Mini allocation bar for refund scenarios */}
      {isRefund && result.expectedRefundCheck > 0 && (
        <CardSection title="Refund Allocation Overview" className="mb-4">
          <MiniStackedBar
            allocations={{
              rent: 0,
              textbooks: 0,
              emergencySavings: 0,
              investing: 0,
            }}
            total={result.expectedRefundCheck}
          />
          <p className="mt-2 text-sm text-slate-500">Use the Allocation Planner tab to assign your refund.</p>
        </CardSection>
      )}

      {/* Waterfall Breakdown */}
      <CardSection title="Bursar Waterfall Breakdown">
        <div className="space-y-3 text-sm">
          <WaterfallRow
            label="Direct School Charges"
            value={result.display.directBilledCharges}
            detail={result.status === "out-of-pocket" ? "Tuition + Fees + On-Campus Housing" : "Tuition + Fees" + (result.inputs.coa.housingBilledBySchool ? " + On-Campus Housing" : "")}
          />
          <WaterfallRow
            label="− Non-Refundable Institutional Aid Applied"
            value={result.display.nonRefundableApplied}
            detail={`${result.display.totalNonRefundableAid} total • ${result.display.forfeitedNonRefundableAid} forfeited`}
            isReduction
          />
          <WaterfallRow
            label="= Remaining Bill After Institutional Aid"
            value={result.display.remainingBillAfterNonRefundable}
            isSubtotal
          />
          <WaterfallRow
            label="− Refundable Aid Applied to Bill"
            value={result.display.refundableAppliedToBill}
            detail={`${result.display.totalRefundableAid} total refundable aid`}
            isReduction
          />
          <WaterfallRow
            label={isRefund ? "= Expected Refund Check 💰" : isOutOfPocket ? "= Net Out-of-Pocket Due 💸" : "= Balanced ⚖️"}
            value={isRefund ? result.display.expectedRefundCheck : isOutOfPocket ? result.display.netOutOfPocketBilled : "$0.00"}
            isTotal
            highlight={isRefund ? "success" : isOutOfPocket ? "danger" : "info"}
          />
        </div>
      </CardSection>

      {/* Warnings */}
      {result.validationWarnings.length > 0 && (
        <CardFooter divided={false}>
          <div className="space-y-2" role="alert">
            {result.validationWarnings.map((w, i) => (
              <div key={i} className={`flex gap-2 p-3 rounded-lg text-sm ${
                w.severity === "error" ? "bg-rose-50 border border-rose-200 text-rose-800" :
                w.severity === "warning" ? "bg-amber-50 border border-amber-200 text-amber-800" :
                "bg-sky-50 border border-sky-200 text-sky-800"
              }`}>
                <span className="flex-shrink-0 mt-0.5">{w.severity === "error" ? "✕" : w.severity === "warning" ? "⚠" : "ℹ"}</span>
                <span>{w.message}</span>
              </div>
            ))}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

function WaterfallRow({
  label,
  value,
  detail,
  isReduction = false,
  isSubtotal = false,
  isTotal = false,
  highlight,
}: {
  label: string;
  value: string;
  detail?: string;
  isReduction?: boolean;
  isSubtotal?: boolean;
  isTotal?: boolean;
  highlight?: "success" | "danger" | "info";
}) {
  const highlightColors = {
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
    danger: "text-rose-700 bg-rose-50 border-rose-200",
    info: "text-sky-700 bg-sky-50 border-sky-200",
  };

  return (
    <div
      className={`
        flex items-center justify-between gap-4 p-3 rounded-lg border
        ${isTotal ? "font-semibold text-base" : "text-sm"}
        ${isSubtotal ? "bg-slate-50 border-slate-200" : ""}
        ${highlight ? highlightColors[highlight] : ""}
      `}
    >
      <div className="flex-1 min-w-0">
        <p className={isTotal ? "font-semibold" : ""} style={{ color: isReduction ? "#6b7280" : "inherit" }}>
          {isReduction && "− "}{label}
        </p>
        {detail && <p className="text-xs text-slate-500 truncate">{detail}</p>}
      </div>
      <div className="flex items-center gap-3 text-right">
        <span className={`font-mono tabular-nums ${isReduction ? "text-slate-500" : ""} ${isTotal ? "font-bold" : ""}`}>
          {isReduction ? "−" : ""}{value}
        </span>
      </div>
    </div>
  );
}