/**
 * FinancialAidCard — Input form for financial aid awards.
 * Separated into Non-Refundable Institutional Aid vs Refundable Aid.
 */

import { MoneyInput } from "./ui/MoneyInput";
import { Card, CardSection } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { formatCents, dollarsToCents } from "../lib/format";
import type { FinancialAidInput, NonRefundableAidInput, RefundableAidInput } from "../lib/refundCalculator";

interface FinancialAidCardProps {
  value: FinancialAidInput;
  onChange: (value: FinancialAidInput) => void;
  /** Total non-refundable aid (for display). */
  totalNonRefundable: number | undefined; // cents
  /** Total refundable aid (for display). */
  totalRefundable: number | undefined; // cents
  /** Forfeited non-refundable aid (for warning). */
  forfeitedNonRefundable: number | undefined; // cents
}

function AidSection({
  title,
  subtitle,
  fields,
  total,
  totalLabel,
  variant = "default",
}: {
  title: string;
  subtitle: string;
  fields: Array<{ key: keyof NonRefundableAidInput | keyof RefundableAidInput; label: string; helperText: string; valueCents: number; onChange: (cents: number) => void }>;
  total: number | undefined;
  totalLabel: string | undefined;
  variant?: "default" | "info";
}) {
  return (
    <CardSection title={title}>
      <p className="text-sm text-slate-500 mb-4">{subtitle}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <MoneyInput
            key={field.key}
            label={field.label}
            valueCents={field.valueCents}
            onChangeCents={field.onChange}
            placeholder="0.00"
            helperText={field.helperText}
          />
        ))}
      </div>
      {total !== undefined && totalLabel && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <Badge variant={variant === "info" ? "outline-info" : "outline"} size="md">
            <span className="font-mono tabular-nums">{formatCents(total)}</span> {totalLabel}
          </Badge>
        </div>
      )}
    </CardSection>
  );
}

export function FinancialAidCard({
  value,
  onChange,
  totalNonRefundable,
  totalRefundable,
  forfeitedNonRefundable,
}: FinancialAidCardProps) {
  const updateNonRefundable = (key: keyof NonRefundableAidInput, cents: number) => {
    onChange({ ...value, institutionalNonRefundable: { ...value.institutionalNonRefundable, [key]: cents } });
  };

  const updateRefundable = (key: keyof RefundableAidInput, cents: number) => {
    onChange({ ...value, refundableAid: { ...value.refundableAid, [key]: cents } });
  };

  return (
    <Card title="Financial Aid Awards" subtitle="Enter all aid from your award letter">
      <div className="space-y-6">
        {/* Non-Refundable Institutional Aid */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="warning" dot size="sm">Non-Refundable Institutional Aid</Badge>
            <span className="text-xs text-amber-700">Cannot become a cash refund • Only pays direct school charges</span>
          </div>
          <AidSection
            title=""
            subtitle="Tuition waivers, restricted scholarships, institutional grants"
            fields={[
              {
                key: "grants",
                label: "Institutional Grants",
                helperText: "Need-based institutional grants (tuition waivers, etc.)",
                valueCents: dollarsToCents(value.institutionalNonRefundable.grants),
                onChange: (c) => updateNonRefundable("grants", c),
              },
              {
                key: "scholarships",
                label: "Institutional Scholarships",
                helperText: "Merit/academic scholarships from the school",
                valueCents: dollarsToCents(value.institutionalNonRefundable.scholarships),
                onChange: (c) => updateNonRefundable("scholarships", c),
              },
            ]}
            total={totalNonRefundable}
            totalLabel="Total Non-Refundable Aid"
            variant="default"
          />
          {forfeitedNonRefundable && forfeitedNonRefundable > 0 && (
            <div className="mt-3 p-3 bg-amber-100 border border-amber-300 rounded-lg">
              <Badge variant="warning" dot size="sm" className="mb-2">⚠️ Forfeited Aid</Badge>
              <p className="text-sm text-amber-800">
                {formatCents(forfeitedNonRefundable)} of institutional aid exceeds your direct school charges and cannot be used.
                This aid is <strong>forfeited</strong> — it does not become a cash refund.
              </p>
            </div>
          )}
        </div>

        {/* Refundable Aid */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="success" dot size="sm">Refundable Aid</Badge>
            <span className="text-xs text-emerald-700">Pays remaining bill first • Surplus becomes your refund check</span>
          </div>
          <AidSection
            title=""
            subtitle="Federal grants, external scholarships, federal loans"
            fields={[
              {
                key: "federalPellOrGrants",
                label: "Federal Pell / State Grants",
                helperText: "Pell Grant, FSEOG, state need-based grants",
                valueCents: dollarsToCents(value.refundableAid.federalPellOrGrants),
                onChange: (c) => updateRefundable("federalPellOrGrants", c),
              },
              {
                key: "externalScholarships",
                label: "External Scholarships",
                helperText: "Private/community scholarships (typically refundable)",
                valueCents: dollarsToCents(value.refundableAid.externalScholarships),
                onChange: (c) => updateRefundable("externalScholarships", c),
              },
              {
                key: "federalLoans",
                label: "Federal Loans",
                helperText: "Direct Subsidized/Unsubsidized, PLUS, etc.",
                valueCents: dollarsToCents(value.refundableAid.federalLoans),
                onChange: (c) => updateRefundable("federalLoans", c),
              },
            ]}
            total={totalRefundable}
            totalLabel="Total Refundable Aid"
            variant="info"
          />
        </div>
      </div>
    </Card>
  );
}