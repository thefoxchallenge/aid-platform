/**
 * HousingComparison — Side-by-side on-campus vs off-campus comparison.
 */

import { useState, useMemo } from "react";
import { Card, CardSection } from "./ui/Card";
import { Badge, StatusBadge } from "./ui/Badge";
import { MoneyInput } from "./ui/MoneyInput";
import { MiniStackedBar } from "./ui/StackedBar";
import { formatCents, dollarsToCents, centsToDollars } from "../lib/format";
import { compareHousingScenarios } from "../lib/housingComparison";
import type { CostOfAttendanceInput, FinancialAidInput } from "../lib/refundCalculator";

interface HousingComparisonProps {
  /** Base COA inputs (tuition, fees, housing amount). */
  baseCoa: CostOfAttendanceInput;
  /** Financial aid inputs. */
  aid: FinancialAidInput;
  /** Optional custom off-campus monthly rent estimate. */
  offCampusMonthlyRent?: number;
  /** Term length in months. */
  termMonths?: number;
  /** Called when user updates off-campus rent estimate. */
  onOffCampusRentChange?: (monthlyRent: number) => void;
}

const ICON_MAP = {
  "on-campus": "🏫",
  "off-campus": "🏠",
};

export function HousingComparison({ baseCoa, aid, offCampusMonthlyRent = 0, termMonths = 4.5 }: HousingComparisonProps) {
  const [customRent, setCustomRent] = useState(offCampusMonthlyRent);

  const comparison = useMemo(
    () => compareHousingScenarios(baseCoa, aid, customRent || offCampusMonthlyRent, termMonths),
    [baseCoa, aid, customRent, offCampusMonthlyRent, termMonths]
  );

  return (
    <Card title="Housing Comparison" subtitle="On-campus vs. off-campus: see how your choice affects aid, refunds, and total cost">
      {/* Off-campus rent input */}
      <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Off-Campus Monthly Rent Estimate (for comparison)
        </label>
        <MoneyInput
          valueCents={dollarsToCents(customRent || offCampusMonthlyRent)}
          onChangeCents={(c) => setCustomRent(centsToDollars(c))}
          placeholder="1,200"
          helperText={`Per month • Term: ${termMonths} months • Total: ${formatCents(dollarsToCents((customRent || offCampusMonthlyRent) * termMonths))}`}
        />
      </div>

      {/* Side-by-side comparison cards */}
      <div className="grid gap-6 lg:grid-cols-2 mb-6">
        {["on-campus", "off-campus"].map((scenario) => {
          const result = scenario === "on-campus" ? comparison.onCampus : comparison.offCampus;
          const isFavored = comparison.recommendation.favoredScenario === scenario || comparison.recommendation.favoredScenario === "similar";

          return (
            <Card
              key={scenario}
              className={`relative ${isFavored && comparison.recommendation.favoredScenario !== "similar" ? "ring-2 ring-emerald-300 bg-emerald-50/50" : ""}`}
              padding="md"
            >
              {isFavored && comparison.recommendation.favoredScenario !== "similar" && (
                <div className="absolute -top-2 -right-2">
                  <Badge variant="success" size="sm">Recommended</Badge>
                </div>
              )}

              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl" aria-hidden="true">{ICON_MAP[scenario as keyof typeof ICON_MAP]}</span>
                <h3 className="text-lg font-semibold text-slate-900 capitalize">{scenario.replace("-", " ")}</h3>
                <StatusBadge status={result.summary.status} />
              </div>

              <div className="space-y-3 text-sm">
                <MetricRow label="Direct School Bill" value={formatCents(result.summary.directBilledCharges)} detail={`Tuition + Fees${scenario === "on-campus" ? " + Housing" : ""}`} />
                <MetricRow label="Expected Refund Check" value={formatCents(result.summary.expectedRefundCheck)} highlight={result.summary.expectedRefundCheck > 0 ? "success" : "neutral"} />
                <MetricRow label="Net Out-of-Pocket (Billed)" value={formatCents(result.summary.netOutOfPocketBilled)} highlight={result.summary.netOutOfPocketBilled > 0 ? "danger" : "success"} />
                <MetricRow label="True Affordability Gap" value={formatCents(result.summary.netOutOfPocketTotalCoa)} highlight={result.summary.netOutOfPocketTotalCoa > 0 ? "warning" : "success"} detail="Includes off-campus housing" />
                {result.summary.forfeitedNonRefundableAid > 0 && (
                  <MetricRow label="Forfeited Institutional Aid" value={formatCents(result.summary.forfeitedNonRefundableAid)} highlight="warning" detail="Exceeds direct charges" />
                )}
              </div>

              {/* Mini allocation bar */}
              <div className="mt-4 pt-4 border-t border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-2">Refund Allocation Potential</p>
                <MiniStackedBar
                  allocations={{
                    rent: 0,
                    textbooks: 0,
                    emergencySavings: 0,
                    investing: 0,
                  }}
                  total={result.summary.expectedRefundCheck}
                  height={12}
                />
                <p className="mt-1 text-xs text-slate-500">
                  {result.summary.expectedRefundCheck > 0
                    ? `${formatCents(result.summary.expectedRefundCheck)} available to allocate`
                    : "No refund to allocate"}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Delta Summary */}
      <CardSection title="Key Differences (Off-Campus minus On-Campus)">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DeltaCard
            label="Refund Check Difference"
            value={comparison.deltas.refundCheckDelta}
            positiveIsGood={true}
            format={formatCents}
          />
          <DeltaCard
            label="Total Affordability Gap Difference"
            value={comparison.deltas.netOutOfPocketTotalCoaDelta}
            positiveIsGood={false}
            format={formatCents}
          />
          <DeltaCard
            label="Direct Bill Difference"
            value={comparison.deltas.directBilledChargesDelta}
            positiveIsGood={false}
            format={formatCents}
          />
          <DeltaCard
            label="Net Billed Out-of-Pocket Difference"
            value={comparison.deltas.netOutOfPocketBilledDelta}
            positiveIsGood={false}
            format={formatCents}
          />
        </div>
      </CardSection>

      {/* Recommendation */}
      <CardSection title="Recommendation" className="bg-slate-50 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl" aria-hidden="true">
            {comparison.recommendation.favoredScenario === "off-campus" ? "🏠" : comparison.recommendation.favoredScenario === "on-campus" ? "🏫" : "⚖️"}
          </div>
          <div>
            <h4 className="font-semibold text-slate-900">{comparison.recommendation.summary}</h4>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {comparison.recommendation.factors.map((factor, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="flex-shrink-0 text-indigo-500">•</span>
                  <span>{factor}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardSection>

      {/* Break-even analysis */}
      {comparison.breakEven.maxEquivalentMonthlyRent > 0 && (
        <CardSection title="Break-Even Analysis">
          <p className="text-sm text-slate-600">
            You could pay up to <strong>{formatCents(comparison.breakEven.maxEquivalentMonthlyRent)}/month</strong> in off-campus rent
            and still have the same total affordability as living on-campus (assuming {comparison.breakEven.termMonths}-month term).
          </p>
        </CardSection>
      )}
    </Card>
  );
}

function MetricRow({
  label,
  value,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  detail?: string;
  highlight?: "success" | "danger" | "warning" | "neutral";
}) {
  const highlightColors = {
    success: "text-emerald-700",
    danger: "text-rose-700",
    warning: "text-amber-700",
    neutral: "text-slate-700",
  };

  return (
    <div className="flex items-center justify-between gap-4 p-2 rounded-lg bg-white border border-slate-100">
      <div className="flex-1 min-w-0">
        <p className="text-slate-500 truncate">{label}</p>
        {detail && <p className="text-xs text-slate-400 truncate">{detail}</p>}
      </div>
      <div className="text-right">
        <p className={`font-mono tabular-nums font-semibold ${highlightColors[highlight || "neutral"]}`}>{value}</p>
      </div>
    </div>
  );
}

function DeltaCard({
  label,
  value,
  positiveIsGood,
  format,
}: {
  label: string;
  value: number;
  positiveIsGood: boolean;
  format: (cents: number) => string;
}) {
  const isPositive = value > 0;
  const isGood = positiveIsGood ? isPositive : !isPositive;
  const absValue = format(Math.abs(value));

  return (
    <div className={`p-4 rounded-lg border text-center ${isGood ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"}`}>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-bold font-mono tabular-nums ${isGood ? "text-emerald-700" : "text-rose-700"}`}>
        {isPositive ? "+" : "−"}{absValue}
      </p>
      <p className="text-xs mt-1" style={{ color: isGood ? "#065f46" : "#be123c" }}>
        {isGood ? "Favorable" : "Unfavorable"}
      </p>
    </div>
  );
}