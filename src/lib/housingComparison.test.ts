/**
 * Unit tests for housing comparison engine.
 */

import { describe, it, expect } from "vitest";
import { compareHousingScenarios, formatComparisonResult } from "./housingComparison";
import { dollarsToCents } from "./format";
import type { CostOfAttendanceInput, FinancialAidInput } from "./refundCalculator";

const baseCoa: CostOfAttendanceInput = {
  tuition: 12000,
  fees: 1500,
  housing: 8000, // on-campus dorm cost per term
  housingBilledBySchool: false, // will be overridden
};

const baseAid: FinancialAidInput = {
  institutionalNonRefundable: { grants: 3000, scholarships: 2000 },
  refundableAid: { federalPellOrGrants: 6500, externalScholarships: 1000, federalLoans: 5500 },
};

describe("compareHousingScenarios — Core Comparison", () => {
  it("Generates both scenarios with different housingBilledBySchool", () => {
    const result = compareHousingScenarios(baseCoa, baseAid);
    expect(result.onCampus.scenario).toBe("on-campus");
    expect(result.offCampus.scenario).toBe("off-campus");
    expect(result.onCampus.summary.inputs.coa.housingBilledBySchool).toBe(true);
    expect(result.offCampus.summary.inputs.coa.housingBilledBySchool).toBe(false);
  });

  it("On-campus has higher direct billed charges (includes housing)", () => {
    const result = compareHousingScenarios(baseCoa, baseAid);
    expect(result.onCampus.summary.directBilledCharges).toBeGreaterThan(result.offCampus.summary.directBilledCharges);
    expect(result.deltas.directBilledChargesDelta).toBeLessThan(0); // off-campus - on-campus = negative
  });

  it("Off-campus typically yields larger refund check (housing not consuming refundable aid)", () => {
    const result = compareHousingScenarios(baseCoa, baseAid);
    expect(result.offCampus.summary.expectedRefundCheck).toBeGreaterThanOrEqual(result.onCampus.summary.expectedRefundCheck);
    expect(result.deltas.refundCheckDelta).toBeGreaterThanOrEqual(0);
  });

  it("Recommendation favors off-campus when total COA gap is lower", () => {
    // Use custom off-campus rent estimate ($1000/month * 4.5 months = $4500)
    // which is cheaper than on-campus housing ($8000), so off-campus is clearly better
    const result = compareHousingScenarios(baseCoa, baseAid, 1000, 4.5);
    expect(result.recommendation.favoredScenario).toBe("off-campus");
    expect(result.recommendation.factors.length).toBeGreaterThan(0);
  });

  it("Uses custom off-campus rent estimate when provided", () => {
    const customRent = 1200; // $1,200/month
    const result = compareHousingScenarios(baseCoa, baseAid, customRent, 4.5);
    // Off-campus housing should be 1200 * 4.5 = 5400
    expect(result.offCampus.summary.inputs.coa.housing).toBe(dollarsToCents(5400));
  });

  it("Break-even analysis produces a monthly rent figure", () => {
    const result = compareHousingScenarios(baseCoa, baseAid);
    expect(result.breakEven.maxEquivalentMonthlyRent).toBeGreaterThanOrEqual(0);
    expect(result.breakEven.termMonths).toBe(4.5);
  });

  it("Similar scenario when costs are close", () => {
    // Minimal aid - both scenarios similar
    const minimalAid: FinancialAidInput = {
      institutionalNonRefundable: { grants: 0, scholarships: 0 },
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
    };
    const coa: CostOfAttendanceInput = { ...baseCoa, housing: 5000 };
    const result = compareHousingScenarios(coa, minimalAid);
    // With no aid, total COA is same, only billing differs
    expect(result.recommendation.favoredScenario).toBe("similar");
  });

  it("Warns about forfeited institutional aid difference", () => {
    // High institutional aid that exceeds on-campus bill but not off-campus
    const highInstitutionalAid: FinancialAidInput = {
      institutionalNonRefundable: { grants: 25000, scholarships: 0 }, // exceeds both bills
      refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
    };
    const coa: CostOfAttendanceInput = { tuition: 10000, fees: 1000, housing: 8000, housingBilledBySchool: false };
    const result = compareHousingScenarios(coa, highInstitutionalAid);
    const forfeitFactor = result.recommendation.factors.find(f => f.includes("forfeits"));
    expect(forfeitFactor).toBeDefined();
  });
});

describe("formatComparisonResult — Display Formatting", () => {
  it("Returns formatted strings for all key metrics", () => {
    const result = compareHousingScenarios(baseCoa, baseAid);
    const formatted = formatComparisonResult(result);

    expect(formatted.onCampus.directBilledCharges).toContain("$");
    expect(formatted.onCampus.expectedRefundCheck).toContain("$");
    expect(formatted.offCampus.directBilledCharges).toContain("$");
    expect(formatted.offCampus.expectedRefundCheck).toContain("$");
    expect(formatted.deltas.refundCheckDelta).toContain("$");
    expect(typeof formatted.deltas.refundCheckDeltaPositive).toBe("boolean");
    expect(formatted.recommendation.favoredScenario).toBeDefined();
    expect(formatted.breakEven.maxEquivalentMonthlyRent).toContain("$");
  });
});

/* ──────────────────────────────────────────────
 *  Edge Cases
 * ────────────────────────────────────────────── */

describe("Edge Cases", () => {
  it("Handles zero housing cost", () => {
    const coa: CostOfAttendanceInput = { ...baseCoa, housing: 0 };
    const result = compareHousingScenarios(coa, baseAid);
    expect(result.onCampus.summary.directBilledCharges).toBe(result.offCampus.summary.directBilledCharges);
    expect(result.deltas.directBilledChargesDelta).toBe(0);
  });

  it("Handles very high off-campus rent estimate", () => {
    const result = compareHousingScenarios(baseCoa, baseAid, 5000, 4.5); // $5k/month
    expect(result.offCampus.summary.inputs.coa.housing).toBe(dollarsToCents(22500));
    expect(result.offCampus.summary.netOutOfPocketTotalCoa).toBeGreaterThan(result.onCampus.summary.netOutOfPocketTotalCoa);
    expect(result.recommendation.favoredScenario).toBe("on-campus");
  });

  it("Term months = 0 doesn't crash break-even", () => {
    const result = compareHousingScenarios(baseCoa, baseAid, 0, 0);
    expect(result.breakEven.termMonths).toBe(0);
    expect(result.breakEven.maxEquivalentMonthlyRent).toBe(0);
  });
});