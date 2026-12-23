/**
 * Housing Comparison Engine
 * Runs the refund calculator for both on-campus and off-campus scenarios
 * and returns a side-by-side comparison with deltas and recommendations.
 */

import { calculateAidSummary, type AidSummaryResult, type CostOfAttendanceInput, type FinancialAidInput } from "./refundCalculator";

/* ──────────────────────────────────────────────
 *  Types
 * ────────────────────────────────────────────── */

export interface HousingScenarioResult {
  /** "on-campus" | "off-campus" */
  scenario: "on-campus" | "off-campus";
  /** Full calculator result for this scenario. */
  summary: AidSummaryResult;
}

export interface HousingComparisonResult {
  onCampus: HousingScenarioResult;
  offCampus: HousingScenarioResult;

  /** Delta: offCampus - onCampus (positive = off-campus costs more / refunds less). */
  deltas: {
    /** Difference in expected refund check (off-campus minus on-campus). */
    refundCheckDelta: number; // cents
    /** Difference in net out-of-pocket for billed charges. */
    netOutOfPocketBilledDelta: number; // cents
    /** Difference in true affordability gap (total COA). */
    netOutOfPocketTotalCoaDelta: number; // cents
    /** Difference in direct billed charges. */
    directBilledChargesDelta: number; // cents
  };

  /** Plain-language recommendation. */
  recommendation: {
    /** "on-campus" | "off-campus" | "similar" */
    favoredScenario: "on-campus" | "off-campus" | "similar";
    /** Human-readable summary. */
    summary: string;
    /** Key factors driving the recommendation. */
    factors: string[];
  };

  /** Break-even analysis: how much off-campus rent would equal on-campus cost after aid. */
  breakEven: {
    /** Maximum monthly off-campus rent (per term) to match on-campus net cost. */
    maxEquivalentMonthlyRent: number; // cents per term
    /** Assumes standard academic term length in months. */
    termMonths: number;
  };
}

/* ──────────────────────────────────────────────
 *  Core Comparison Function
 * ────────────────────────────────────────────── */

export function compareHousingScenarios(
  baseCoa: CostOfAttendanceInput,
  aid: FinancialAidInput,
  offCampusMonthlyRentEstimate: number = 0, // dollars per month (optional user input)
  termMonths: number = 4.5 // typical semester
): HousingComparisonResult {
  // On-campus scenario: housing is billed by school
  const onCampusCoa: CostOfAttendanceInput = {
    ...baseCoa,
    housingBilledBySchool: true,
  };

  // Off-campus scenario: housing is NOT billed by school
  // If user provided an off-campus rent estimate, use it; otherwise keep base housing amount
  const offCampusCoa: CostOfAttendanceInput = {
    ...baseCoa,
    housingBilledBySchool: false,
    housing: offCampusMonthlyRentEstimate > 0 ? offCampusMonthlyRentEstimate * termMonths : baseCoa.housing,
  };

  const onCampusSummary = calculateAidSummary(onCampusCoa, aid);
  const offCampusSummary = calculateAidSummary(offCampusCoa, aid);

  const onCampus: HousingScenarioResult = { scenario: "on-campus", summary: onCampusSummary };
  const offCampus: HousingScenarioResult = { scenario: "off-campus", summary: offCampusSummary };

  // Compute deltas (off-campus minus on-campus)
  const refundCheckDelta = offCampusSummary.expectedRefundCheck - onCampusSummary.expectedRefundCheck;
  const netOutOfPocketBilledDelta = offCampusSummary.netOutOfPocketBilled - onCampusSummary.netOutOfPocketBilled;
  const netOutOfPocketTotalCoaDelta = offCampusSummary.netOutOfPocketTotalCoa - onCampusSummary.netOutOfPocketTotalCoa;
  const directBilledChargesDelta = offCampusSummary.directBilledCharges - onCampusSummary.directBilledCharges;

  // Determine recommendation
  // Primary metric: netOutOfPocketTotalCoa (true affordability)
  // Secondary: expectedRefundCheck (cash in hand)
  let favoredScenario: "on-campus" | "off-campus" | "similar";
  const factors: string[] = [];

  const totalCoaDiff = netOutOfPocketTotalCoaDelta;
  const refundDiff = refundCheckDelta;

  if (Math.abs(totalCoaDiff) <= dollarsToCents(100)) {
    favoredScenario = "similar";
    factors.push("Total affordability is nearly identical between on-campus and off-campus.");
  } else if (totalCoaDiff < 0) {
    // off-campus has LOWER net out-of-pocket total COA (negative delta = off-campus better)
    favoredScenario = "off-campus";
    factors.push(`Off-campus reduces your total affordability gap by ${formatCents(Math.abs(totalCoaDiff))}.`);
  } else {
    favoredScenario = "on-campus";
    factors.push(`On-campus reduces your total affordability gap by ${formatCents(Math.abs(totalCoaDiff))}.`);
  }

  // Add refund-specific factors
  if (Math.abs(refundDiff) > dollarsToCents(100)) {
    if (refundDiff > 0) {
      factors.push(`Off-campus yields a ${formatCents(refundDiff)} larger refund check.`);
    } else {
      factors.push(`On-campus yields a ${formatCents(Math.abs(refundDiff))} larger refund check.`);
    }
  }

  // Add billing-specific factors
  if (directBilledChargesDelta !== 0) {
    if (directBilledChargesDelta < 0) {
      factors.push(`Off-campus lowers your direct school bill by ${formatCents(Math.abs(directBilledChargesDelta))}.`);
    } else {
      factors.push(`On-campus lowers your direct school bill by ${formatCents(Math.abs(directBilledChargesDelta))}.`);
    }
  }

  // Non-refundable aid impact
  const nrForfeitedOn = onCampusSummary.forfeitedNonRefundableAid;
  const nrForfeitedOff = offCampusSummary.forfeitedNonRefundableAid;
  if (nrForfeitedOn !== nrForfeitedOff) {
    if (nrForfeitedOff > nrForfeitedOn) {
      factors.push(`⚠️ Off-campus forfeits ${formatCents(nrForfeitedOff - nrForfeitedOn)} more institutional aid (exceeds billed charges).`);
    } else {
      factors.push(`⚠️ On-campus forfeits ${formatCents(nrForfeitedOn - nrForfeitedOff)} more institutional aid.`);
    }
  }

  // Break-even analysis: what off-campus rent makes total COA equal?
  // We want: offCampusTotalCoa = onCampusTotalCoa
  // offCampusTotalCoa = tuition + fees + offCampusHousing
  // onCampusTotalCoa = tuition + fees + onCampusHousing
  // But aid application differs because housingBilledBySchool changes what non-refundable aid can cover.
  // Simplified: find offCampusHousing where netOutOfPocketTotalCoa matches.
  // We'll do a binary search approximation.

  const targetCoa = onCampusSummary.netOutOfPocketTotalCoa;
  let low = 0;
  let high = dollarsToCents(50000); // $50k max per term
  let best = baseCoa.housing * 100; // fallback to base

  for (let i = 0; i < 20; i++) {
    const mid = Math.floor((low + high) / 2);
    const testCoa: CostOfAttendanceInput = { ...baseCoa, housingBilledBySchool: false, housing: centsToDollars(mid) };
    const testResult = calculateAidSummary(testCoa, aid);
    if (testResult.netOutOfPocketTotalCoa <= targetCoa) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const maxEquivalentMonthlyRent = termMonths > 0 ? Math.round(best / termMonths) : 0;

  return {
    onCampus,
    offCampus,
    deltas: {
      refundCheckDelta,
      netOutOfPocketBilledDelta,
      netOutOfPocketTotalCoaDelta,
      directBilledChargesDelta,
    },
    recommendation: {
      favoredScenario,
      summary: favoredScenario === "similar"
        ? "On-campus and off-campus have similar total costs after financial aid."
        : favoredScenario === "off-campus"
          ? "Living off-campus appears more affordable after financial aid."
          : "Living on-campus appears more affordable after financial aid.",
      factors,
    },
    breakEven: {
      maxEquivalentMonthlyRent,
      termMonths,
    },
  };
}

/* ──────────────────────────────────────────────
 *  Display Helpers
 * ────────────────────────────────────────────── */

import { centsToDollars, formatCents, dollarsToCents } from "./format";

export function formatComparisonResult(result: HousingComparisonResult) {
  return {
    onCampus: {
      directBilledCharges: formatCents(result.onCampus.summary.directBilledCharges),
      expectedRefundCheck: formatCents(result.onCampus.summary.expectedRefundCheck),
      netOutOfPocketBilled: formatCents(result.onCampus.summary.netOutOfPocketBilled),
      netOutOfPocketTotalCoa: formatCents(result.onCampus.summary.netOutOfPocketTotalCoa),
      forfeitedAid: formatCents(result.onCampus.summary.forfeitedNonRefundableAid),
      status: result.onCampus.summary.status,
    },
    offCampus: {
      directBilledCharges: formatCents(result.offCampus.summary.directBilledCharges),
      expectedRefundCheck: formatCents(result.offCampus.summary.expectedRefundCheck),
      netOutOfPocketBilled: formatCents(result.offCampus.summary.netOutOfPocketBilled),
      netOutOfPocketTotalCoa: formatCents(result.offCampus.summary.netOutOfPocketTotalCoa),
      forfeitedAid: formatCents(result.offCampus.summary.forfeitedNonRefundableAid),
      status: result.offCampus.summary.status,
    },
    deltas: {
      refundCheckDelta: formatCents(Math.abs(result.deltas.refundCheckDelta)),
      refundCheckDeltaPositive: result.deltas.refundCheckDelta > 0,
      netOutOfPocketTotalCoaDelta: formatCents(Math.abs(result.deltas.netOutOfPocketTotalCoaDelta)),
      netOutOfPocketTotalCoaDeltaPositive: result.deltas.netOutOfPocketTotalCoaDelta > 0,
    },
    recommendation: result.recommendation,
    breakEven: {
      maxEquivalentMonthlyRent: formatCents(result.breakEven.maxEquivalentMonthlyRent),
      termMonths: result.breakEven.termMonths,
    },
  };
}