/**
 * CostOfAttendanceCard — Input form for tuition, fees, housing.
 */

import { type ChangeEvent } from "react";
import { MoneyInput } from "./ui/MoneyInput";
import { Card, CardSection } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { parseDollarInput, formatCents, dollarsToCents } from "../lib/format";
import type { CostOfAttendanceInput } from "../lib/refundCalculator";

interface CostOfAttendanceCardProps {
  value: CostOfAttendanceInput;
  onChange: (value: CostOfAttendanceInput) => void;
  /** Total direct billed charges (for display). */
  directBilledCharges?: number; // cents
  /** Total COA (for display). */
  totalCoa?: number; // cents
}

export function CostOfAttendanceCard({ value, onChange, directBilledCharges, totalCoa }: CostOfAttendanceCardProps) {
  const updateField = (field: keyof CostOfAttendanceInput, val: string | number) => {
    const num = typeof val === "string" ? parseDollarInput(val) : val;
    onChange({ ...value, [field]: num });
  };

  const handleHousingToggle = (e: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...value, housingBilledBySchool: e.target.checked });
  };

  return (
    <Card title="Cost of Attendance" subtitle="Enter your school's estimated costs for the term">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MoneyInput
            label="Tuition"
            valueCents={dollarsToCents(value.tuition)}
            onChangeCents={(c) => updateField("tuition", c)}
            placeholder="12,000.00"
            helperText="Per term tuition charged by institution"
          />
          <MoneyInput
            label="Mandatory Fees"
            valueCents={dollarsToCents(value.fees)}
            onChangeCents={(c) => updateField("fees", c)}
            placeholder="1,500.00"
            helperText="Technology, health, activity fees, etc."
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <MoneyInput
              label="Housing"
              valueCents={dollarsToCents(value.housing)}
              onChangeCents={(c) => updateField("housing", c)}
              placeholder="8,000.00"
              helperText="On-campus dorm/meal plan OR off-campus rent estimate"
            />
          </div>
        </div>

        {/* Housing toggle */}
        <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <input
            type="checkbox"
            id="housing-billed"
            checked={value.housingBilledBySchool}
            onChange={handleHousingToggle}
            className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
          />
          <label htmlFor="housing-billed" className="flex flex-col gap-1 cursor-pointer">
            <span className="font-medium text-slate-900">Housing is billed directly by the school (on-campus)</span>
            <span className="text-sm text-slate-500">
              When checked, housing is part of your direct school bill and can be covered by institutional aid.
              When unchecked, housing is an off-campus expense paid from your refund or pocket.
            </span>
          </label>
        </div>

        {/* Summary badges */}
        {(directBilledCharges !== undefined || totalCoa !== undefined) && (
          <CardSection title="Summary">
            <div className="flex flex-wrap gap-3">
              {directBilledCharges !== undefined && (
                <Badge variant="outline" size="md">
                  <span className="font-mono tabular-nums">{formatCents(directBilledCharges)}</span> Direct School Bill
                </Badge>
              )}
              {totalCoa !== undefined && (
                <Badge variant="outline-info" size="md">
                  <span className="font-mono tabular-nums">{formatCents(totalCoa)}</span> Total Cost of Attendance
                </Badge>
              )}
            </div>
          </CardSection>
        )}
      </div>
    </Card>
  );
}