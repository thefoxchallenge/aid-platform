/**
 * Unit tests for the refund calculation engine.
 * Run with: npm test
 */

import { describe, it, expect } from "vitest";
import {
  calculateAidSummary,
  validateAllocation,
  emptyAllocation,
  clampAllocationForCategory,
  applyPresetAllocation,
} from "./refundCalculator";
import {
  dollarsToCents,
  centsToDollars,
  distributeProportionally,
  safePercent,
  parseDollarInput,
} from "./format";
import type { CostOfAttendanceInput, FinancialAidInput, RefundAllocation } from "./refundCalculator";

/* ──────────────────────────────────────────────
 *  Helper Builders
 * ────────────────────────────────────────────── */

const baseCoa: CostOfAttendanceInput = {
  tuition: 12000,
  fees: 1500,
  housing: 8000,
  housingBilledBySchool: false,
};

const baseAid: FinancialAidInput = {
  institutionalNonRefundable: { grants: 3000, scholarships: 2000 },
  refundableAid: { federalPellOrGrants: 6500, externalScholarships: 1000, federalLoans: 5500 },
};

/* ──────────────────────────────────────────────
 *  Core Calculation Tests
 * ────────────────────────────────────────────── */

describe("calculateAidSummary — Core Ledger", () => {
  it("Scenario 1: Surplus refund (off-campus housing)", () => {
    const result = calculateAidSummary(baseCoa, baseAid);

    // Direct billed charges = tuition + fees = 13,500 (housing not billed)
    expect(result.directBilledCharges).toBe(dollarsToCents(13500));
    expect(result.totalCostOfAttendance).toBe(dollarsToCents(21500));

    // Non-refundable aid = 5,000, applied to bill (capped at 13,500) → 5,000 applied, 0 forfeited
    expect(result.totalNonRefundableAid).toBe(dollarsToCents(5000));
    expect(result.nonRefundableApplied).toBe(dollarsToCents(5000));
    expect(result.forfeitedNonRefundableAid).toBe(0);

    // Remaining bill = 13,500 - 5,000 = 8,500
    expect(result.remainingBillAfterNonRefundable).toBe(dollarsToCents(8500));

    // Refundable aid = 6,500 + 1,000 + 5,500 = 13,000
    expect(result.totalRefundableAid).toBe(dollarsToCents(13000));

    // Refundable applied to bill = min(13,000, 8,500) = 8,500
    expect(result.refundableAppliedToBill).toBe(dollarsToCents(8500));

    // Expected refund = 13,000 - 8,500 = 4,500
    expect(result.expectedRefundCheck).toBe(dollarsToCents(4500));
    expect(result.netOutOfPocketBilled).toBe(0);

    // True COA gap = 21,500 - (5,000 + 13,000) = 3,500 (off-campus housing not fully covered)
    expect(result.netOutOfPocketTotalCoa).toBe(dollarsToCents(3500));
    expect(result.unallocatedOffCampusHousing).toBe(dollarsToCents(8000));
    expect(result.status).toBe("refund");
  });

  it("Scenario 2: Non-refundable aid cap enforcement (forfeited aid)", () => {
    const coa: CostOfAttendanceInput = { ...baseCoa, tuition: 5000, fees: 500, housing: 0, housingBilledBySchool: false };
    const aid: FinancialAidInput = {
      institutionalNonRefundable: { grants: 10000, scholarships: 0 }, // exceeds direct charges
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
    };
    const result = calculateAidSummary(coa, aid);

    expect(result.directBilledCharges).toBe(dollarsToCents(5500));
    expect(result.totalNonRefundableAid).toBe(dollarsToCents(10000));
    expect(result.nonRefundableApplied).toBe(dollarsToCents(5500)); // capped at bill
    expect(result.forfeitedNonRefundableAid).toBe(dollarsToCents(4500)); // 10,000 - 5,500
    expect(result.expectedRefundCheck).toBe(0); // never turns into cash
    expect(result.netOutOfPocketBilled).toBe(0);
    expect(result.status).toBe("balanced");

    const forfeitWarning = result.validationWarnings.find(w => w.code === "FORFEITED_NON_REFUNDABLE_AID");
    expect(forfeitWarning).toBeDefined();
    expect(forfeitWarning?.severity).toBe("warning");
  });

  it("Scenario 3: Out-of-pocket deficit (aid < billed charges)", () => {
    const coa: CostOfAttendanceInput = { tuition: 20000, fees: 1000, housing: 0, housingBilledBySchool: false };
    const aid: FinancialAidInput = {
      institutionalNonRefundable: { grants: 2000, scholarships: 1000 },
      refundableAid: { federalPellOrGrants: 5000, externalScholarships: 0, federalLoans: 0 },
    };
    const result = calculateAidSummary(coa, aid);

    expect(result.directBilledCharges).toBe(dollarsToCents(21000));
    expect(result.totalNonRefundableAid).toBe(dollarsToCents(3000));
    expect(result.nonRefundableApplied).toBe(dollarsToCents(3000));
    expect(result.remainingBillAfterNonRefundable).toBe(dollarsToCents(18000));
    expect(result.totalRefundableAid).toBe(dollarsToCents(5000));
    expect(result.refundableAppliedToBill).toBe(dollarsToCents(5000));
    expect(result.expectedRefundCheck).toBe(0);
    expect(result.netOutOfPocketBilled).toBe(dollarsToCents(13000)); // 18,000 - 5,000
    expect(result.status).toBe("out-of-pocket");

    const gapWarning = result.validationWarnings.find(w => w.code === "AFFORDABILITY_GAP");
    expect(gapWarning).toBeDefined();
  });

  it("Scenario 4: On-campus vs Off-campus housing toggle", () => {
    const coaOnCampus: CostOfAttendanceInput = { ...baseCoa, housingBilledBySchool: true };
    const coaOffCampus: CostOfAttendanceInput = { ...baseCoa, housingBilledBySchool: false };

    const onCampusResult = calculateAidSummary(coaOnCampus, baseAid);
    const offCampusResult = calculateAidSummary(coaOffCampus, baseAid);

    // On-campus: housing is part of direct billed charges
    expect(onCampusResult.directBilledCharges).toBe(dollarsToCents(21500));
    expect(onCampusResult.unallocatedOffCampusHousing).toBe(0);

    // Off-campus: housing is NOT part of direct billed charges
    expect(offCampusResult.directBilledCharges).toBe(dollarsToCents(13500));
    expect(offCampusResult.unallocatedOffCampusHousing).toBe(dollarsToCents(8000));

    // On-campus leaves less refund because housing consumes refundable aid first
    expect(onCampusResult.expectedRefundCheck).toBeLessThan(offCampusResult.expectedRefundCheck);
  });

  it("Scenario 5: Zero / negative input sanitization", () => {
    const coa: CostOfAttendanceInput = { tuition: -100, fees: 0, housing: 5000, housingBilledBySchool: false };
    const aid: FinancialAidInput = {
      institutionalNonRefundable: { grants: -500, scholarships: 1000 },
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
    };
    const result = calculateAidSummary(coa, aid);

    // Negative values clamped to 0
    expect(result.inputs.coa.tuition).toBe(0);
    expect(result.inputs.aid.institutionalNonRefundable.grants).toBe(0);
    expect(result.inputs.coa.fees).toBe(0);

    const negCoaWarning = result.validationWarnings.find(w => w.code === "NEGATIVE_COA_INPUT");
    const negAidWarning = result.validationWarnings.find(w => w.code === "NEGATIVE_AID_INPUT");
    expect(negCoaWarning).toBeDefined();
    expect(negAidWarning).toBeDefined();
  });

  it("Balanced scenario: aid exactly covers bill, no refund", () => {
    const coa: CostOfAttendanceInput = { tuition: 10000, fees: 1000, housing: 0, housingBilledBySchool: false };
    const aid: FinancialAidInput = {
      institutionalNonRefundable: { grants: 5000, scholarships: 0 },
      refundableAid: { federalPellOrGrants: 6000, externalScholarships: 0, federalLoans: 0 },
    };
    const result = calculateAidSummary(coa, aid);

    expect(result.expectedRefundCheck).toBe(0);
    expect(result.netOutOfPocketBilled).toBe(0);
    expect(result.status).toBe("balanced");
  });
});

/* ──────────────────────────────────────────────
 *  Allocation Engine Tests
 * ────────────────────────────────────────────── */

describe("validateAllocation — Remaining Balance Validation", () => {
  const refund = dollarsToCents(4500); // $4,500 refund check

  it("Exact allocation to zero remaining", () => {
    const alloc: RefundAllocation = {
      rent: dollarsToCents(2000),
      textbooks: dollarsToCents(1000),
      emergencySavings: dollarsToCents(1000),
      investing: dollarsToCents(500),
    };
    const result = validateAllocation(alloc, refund);
    expect(result.totalAllocated).toBe(refund);
    expect(result.remainingBalance).toBe(0);
    expect(result.isFullyAllocated).toBe(true);
    expect(result.isOverAllocated).toBe(false);
  });

  it("Under-allocated (positive remaining)", () => {
    const alloc: RefundAllocation = { rent: dollarsToCents(1000), textbooks: 0, emergencySavings: 0, investing: 0 };
    const result = validateAllocation(alloc, refund);
    expect(result.remainingBalance).toBe(dollarsToCents(3500));
    expect(result.isFullyAllocated).toBe(false);
    expect(result.isOverAllocated).toBe(false);
  });

  it("Over-allocated (negative remaining)", () => {
    const alloc: RefundAllocation = {
      rent: dollarsToCents(3000),
      textbooks: dollarsToCents(2000),
      emergencySavings: 0,
      investing: 0,
    };
    const result = validateAllocation(alloc, refund);
    expect(result.remainingBalance).toBe(dollarsToCents(-500));
    expect(result.isOverAllocated).toBe(true);
    expect(result.isFullyAllocated).toBe(false);
  });

  it("Percentages sum to ~100 when fully allocated", () => {
    const alloc: RefundAllocation = {
      rent: dollarsToCents(2250),
      textbooks: dollarsToCents(1125),
      emergencySavings: dollarsToCents(675),
      investing: dollarsToCents(450),
    };
    const result = validateAllocation(alloc, refund);
    const sum = Object.values(result.percentages).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100); // exact due to integer math
  });
});

describe("clampAllocationForCategory — Cap Enforcement", () => {
  const refund = dollarsToCents(5000);
  const current: RefundAllocation = { rent: dollarsToCents(2000), textbooks: dollarsToCents(1000), emergencySavings: dollarsToCents(500), investing: 0 };

  it("Allows increase within cap", () => {
    const next = clampAllocationForCategory(current, "rent", dollarsToCents(3000), refund, true);
    expect(next.rent).toBe(dollarsToCents(3000));
    // total = 3000 + 1000 + 500 = 4500 ≤ 5000
  });

  it("Clamps to remaining when cap enabled", () => {
    // current total = 3500 (2000+1000+500), remaining = 1500
    // otherTotal = 1000+500 = 1500, max rent = 5000 - 1500 = 3500
    const next = clampAllocationForCategory(current, "rent", dollarsToCents(5000), refund, true);
    expect(next.rent).toBe(dollarsToCents(3500)); // capped to max allowed (refund - otherTotal)
  });

  it("Allows over-allocation when cap disabled", () => {
    const next = clampAllocationForCategory(current, "rent", dollarsToCents(5000), refund, false);
    expect(next.rent).toBe(dollarsToCents(5000));
  });

  it("Clamps negative input to 0", () => {
    const next = clampAllocationForCategory(current, "textbooks", -100, refund, true);
    expect(next.textbooks).toBe(0);
  });
});

describe("applyPresetAllocation — Quick Presets", () => {
  it("Even split distributes exactly", () => {
    const alloc = applyPresetAllocation(dollarsToCents(10000), "even");
    const total = alloc.rent + alloc.textbooks + alloc.emergencySavings + alloc.investing;
    expect(total).toBe(dollarsToCents(10000));
  });

  it("Rent heavy favors rent", () => {
    const alloc = applyPresetAllocation(dollarsToCents(10000), "rentHeavy");
    expect(alloc.rent).toBeGreaterThan(alloc.textbooks);
    expect(alloc.rent).toBeGreaterThan(alloc.emergencySavings);
    expect(alloc.rent).toBeGreaterThan(alloc.investing);
  });

  it("Savings first favors emergency savings", () => {
    const alloc = applyPresetAllocation(dollarsToCents(10000), "savingsFirst");
    expect(alloc.emergencySavings).toBeGreaterThan(alloc.rent);
    expect(alloc.emergencySavings).toBeGreaterThan(alloc.textbooks);
    expect(alloc.emergencySavings).toBeGreaterThan(alloc.investing);
  });

  it("Auto-rent puts off-campus housing into rent first", () => {
    const offCampusHousing = dollarsToCents(6000);
    const alloc = applyPresetAllocation(dollarsToCents(10000), "autoRent", offCampusHousing);
    expect(alloc.rent).toBeGreaterThanOrEqual(offCampusHousing);
    const total = alloc.rent + alloc.textbooks + alloc.emergencySavings + alloc.investing;
    expect(total).toBe(dollarsToCents(10000));
  });

  it("Auto-rent caps rent at refund amount if housing > refund", () => {
    const offCampusHousing = dollarsToCents(15000);
    const alloc = applyPresetAllocation(dollarsToCents(10000), "autoRent", offCampusHousing);
    expect(alloc.rent).toBe(dollarsToCents(10000));
    expect(alloc.textbooks).toBe(0);
    expect(alloc.emergencySavings).toBe(0);
    expect(alloc.investing).toBe(0);
  });

  it("Returns empty allocation for zero/negative refund", () => {
    expect(applyPresetAllocation(0, "even")).toEqual(emptyAllocation());
    expect(applyPresetAllocation(-100, "even")).toEqual(emptyAllocation());
  });
});

/* ──────────────────────────────────────────────
 *  Format / Math Utility Tests
 * ────────────────────────────────────────────── */

describe("Format & Math Utilities", () => {
  it("dollarsToCents / centsToDollars round-trip", () => {
    expect(centsToDollars(dollarsToCents(1234.56))).toBe(1234.56);
    expect(centsToDollars(dollarsToCents(0.01))).toBe(0.01);
    expect(centsToDollars(dollarsToCents(1000))).toBe(1000);
  });

  it("parseDollarInput handles various formats", () => {
    expect(parseDollarInput("1,234.56")).toBe(dollarsToCents(1234.56));
    expect(parseDollarInput("$1,234.56")).toBe(dollarsToCents(1234.56));
    expect(parseDollarInput("1000")).toBe(dollarsToCents(1000));
    expect(parseDollarInput("")).toBe(0);
    expect(parseDollarInput("abc")).toBe(0);
  });

  it("safePercent handles zero total", () => {
    expect(safePercent(100, 0)).toBe(0);
    expect(safePercent(0, 0)).toBe(0);
    expect(safePercent(50, 100)).toBe(50);
    expect(safePercent(150, 100)).toBe(100); // clamped
  });

  it("distributeProportionally sums exactly to total", () => {
    const result = distributeProportionally(dollarsToCents(10000), [1, 1, 1]);
    expect(result.reduce((a: number, b: number) => a + b, 0)).toBe(dollarsToCents(10000));
    // 10000 dollars = 1,000,000 cents, split 3 ways = 333334, 333333, 333333
    expect(result[0]).toBe(333334); // first gets remainder
    expect(result[1]).toBe(333333);
    expect(result[2]).toBe(333333);
  });

  it("distributeProportionally handles zero total", () => {
    expect(distributeProportionally(0, [1, 2, 3])).toEqual([0, 0, 0]);
    expect(distributeProportionally(1000, [0, 0, 0])).toEqual([0, 0, 0]);
  });
});

/* ──────────────────────────────────────────────
 *  Cent Precision Edge Cases (floating-point safety)
 * ────────────────────────────────────────────── */

describe("Cent Precision — Floating Point Safety", () => {
  it("Repeated 33.33 + 33.33 + 33.34 = 100.00 exactly", () => {
    const a = dollarsToCents(33.33);
    const b = dollarsToCents(33.33);
    const c = dollarsToCents(33.34);
    expect(a + b + c).toBe(dollarsToCents(100));
  });

  it("0.1 + 0.2 cent math is exact", () => {
    const a = dollarsToCents(0.1);
    const b = dollarsToCents(0.2);
    expect(a + b).toBe(dollarsToCents(0.3));
  });

  it("Large numbers stay precise", () => {
    const large = dollarsToCents(999999.99);
    expect(large).toBe(99999999);
    expect(centsToDollars(large)).toBe(999999.99);
  });
});