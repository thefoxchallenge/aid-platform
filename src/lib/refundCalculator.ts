/**
 * Core Financial Aid Refund Calculation Engine
 *
 * All monetary calculations operate in integer cents to avoid floating-point drift.
 * Types are strict; no `any`, no loose index access.
 */

import { dollarsToCents, clampCentsMinZero, formatCents, safePercent, distributeProportionally } from "./format";

/* ──────────────────────────────────────────────
 *  Input Types (what the UI collects)
 * ────────────────────────────────────────────── */

export interface CostOfAttendanceInput {
  /** Tuition & mandatory fees billed by the institution. */
  tuition: number; // dollars
  /** Mandatory fees (technology, health, activity, etc.) billed by the institution. */
  fees: number; // dollars
  /** Housing cost for the term. */
  housing: number; // dollars
  /**
   * If true, housing is billed directly by the school (on-campus dorm/meal plan).
   * If false, housing is an off-campus estimate paid by the student from refund/pocket.
   */
  housingBilledBySchool: boolean;
}

export interface NonRefundableAidInput {
  /** Institutional grants that cannot be refunded as cash (tuition waivers, restricted scholarships). */
  grants: number; // dollars
  /** Institutional scholarships that cannot be refunded as cash. */
  scholarships: number; // dollars
}

export interface RefundableAidInput {
  /** Federal Pell Grant, FSEOG, state grants, etc. */
  federalPellOrGrants: number; // dollars
  /** External/private scholarships (typically refundable). */
  externalScholarships: number; // dollars
  /** Federal Direct Loans (Subsidized/Unsubsidized), PLUS, etc. */
  federalLoans: number; // dollars
}

export interface FinancialAidInput {
  institutionalNonRefundable: NonRefundableAidInput;
  refundableAid: RefundableAidInput;
}

/* ──────────────────────────────────────────────
 *  Internal Cents Types (used for calculation)
 * ────────────────────────────────────────────── */

interface CostOfAttendanceCents {
  tuition: number;
  fees: number;
  housing: number;
  housingBilledBySchool: boolean;
}

interface NonRefundableAidCents {
  grants: number;
  scholarships: number;
}

interface RefundableAidCents {
  federalPellOrGrants: number;
  externalScholarships: number;
  federalLoans: number;
}

interface FinancialAidCents {
  institutionalNonRefundable: NonRefundableAidCents;
  refundableAid: RefundableAidCents;
}

/* ──────────────────────────────────────────────
 *  Output / Result Types
 * ────────────────────────────────────────────── */

export type AidStatus = "refund" | "balanced" | "out-of-pocket";

export interface ValidationWarning {
  code: string;
  message: string;
  severity: "info" | "warning" | "error";
}

export interface AidSummaryResult {
  // Inputs echoed back in cents for transparency
  inputs: {
    coa: CostOfAttendanceCents;
    aid: FinancialAidCents;
  };

  // Derived values (all in cents)
  directBilledCharges: number; // tuition + fees + (housingBilledBySchool ? housing : 0)
  totalCostOfAttendance: number; // tuition + fees + housing

  totalNonRefundableAid: number; // grants + scholarships (institutional)
  nonRefundableApplied: number; // min(totalNonRefundableAid, directBilledCharges)
  forfeitedNonRefundableAid: number; // max(0, totalNonRefundableAid - directBilledCharges)

  remainingBillAfterNonRefundable: number; // directBilledCharges - nonRefundableApplied

  totalRefundableAid: number; // federal grants + external scholarships + federal loans
  refundableAppliedToBill: number; // min(totalRefundableAid, remainingBillAfterNonRefundable)

  expectedRefundCheck: number; // max(0, totalRefundableAid - remainingBillAfterNonRefundable)
  netOutOfPocketBilled: number; // max(0, remainingBillAfterNonRefundable - totalRefundableAid)

  /** True affordability gap including off-campus housing not covered by aid. */
  netOutOfPocketTotalCoa: number; // max(0, totalCostOfAttendance - (nonRefundableApplied + totalRefundableAid))

  /** Off-campus housing amount that must be covered from refund or pocket. */
  unallocatedOffCampusHousing: number; // housingBilledBySchool ? 0 : housing

  status: AidStatus;

  /** Human-readable warnings for the UI. */
  validationWarnings: ValidationWarning[];

  /** Convenience: all dollar-formatted strings for display. */
  display: {
    directBilledCharges: string;
    totalCostOfAttendance: string;
    totalNonRefundableAid: string;
    nonRefundableApplied: string;
    forfeitedNonRefundableAid: string;
    remainingBillAfterNonRefundable: string;
    totalRefundableAid: string;
    refundableAppliedToBill: string;
    expectedRefundCheck: string;
    netOutOfPocketBilled: string;
    netOutOfPocketTotalCoa: string;
    unallocatedOffCampusHousing: string;
  };
}

/* ──────────────────────────────────────────────
 *  Allocation Types
 * ────────────────────────────────────────────── */

export type AllocationCategory = "rent" | "textbooks" | "emergencySavings" | "investing";

export const ALLOCATION_CATEGORIES: AllocationCategory[] = ["rent", "textbooks", "emergencySavings", "investing"];

export const ALLOCATION_LABELS: Record<AllocationCategory, string> = {
  rent: "Rent & Housing",
  textbooks: "Textbooks & Supplies",
  emergencySavings: "Emergency Savings",
  investing: "Investing",
};

export const ALLOCATION_ICONS: Record<AllocationCategory, string> = {
  rent: "home",
  textbooks: "book-open",
  emergencySavings: "shield",
  investing: "trending-up",
};

export interface RefundAllocation {
  rent: number; // cents
  textbooks: number; // cents
  emergencySavings: number; // cents
  investing: number; // cents
}

export interface AllocationValidationResult {
  allocations: RefundAllocation;
  expectedRefundCheck: number; // cents
  totalAllocated: number; // cents
  remainingBalance: number; // cents (expectedRefundCheck - totalAllocated)
  isOverAllocated: boolean; // remainingBalance < 0
  isFullyAllocated: boolean; // remainingBalance === 0
  percentages: Record<AllocationCategory, number>; // 0-100
}

/* ──────────────────────────────────────────────
 *  Input → Cents Conversion (sanitization)
 * ────────────────────────────────────────────── */

function toCents(input: CostOfAttendanceInput): CostOfAttendanceCents {
  return {
    tuition: clampCentsMinZero(dollarsToCents(input.tuition)),
    fees: clampCentsMinZero(dollarsToCents(input.fees)),
    housing: clampCentsMinZero(dollarsToCents(input.housing)),
    housingBilledBySchool: input.housingBilledBySchool,
  };
}

function toCentsAid(input: FinancialAidInput): FinancialAidCents {
  return {
    institutionalNonRefundable: {
      grants: clampCentsMinZero(dollarsToCents(input.institutionalNonRefundable.grants)),
      scholarships: clampCentsMinZero(dollarsToCents(input.institutionalNonRefundable.scholarships)),
    },
    refundableAid: {
      federalPellOrGrants: clampCentsMinZero(dollarsToCents(input.refundableAid.federalPellOrGrants)),
      externalScholarships: clampCentsMinZero(dollarsToCents(input.refundableAid.externalScholarships)),
      federalLoans: clampCentsMinZero(dollarsToCents(input.refundableAid.federalLoans)),
    },
  };
}

/* ──────────────────────────────────────────────
 *  Core Calculation
 * ────────────────────────────────────────────── */

export function calculateAidSummary(
  coaInput: CostOfAttendanceInput,
  aidInput: FinancialAidInput
): AidSummaryResult {
  const coa = toCents(coaInput);
  const aid = toCentsAid(aidInput);

  // Direct billed charges = tuition + fees + (on-campus housing)
  const directBilledCharges = coa.tuition + coa.fees + (coa.housingBilledBySchool ? coa.housing : 0);

  // Total COA = everything
  const totalCostOfAttendance = coa.tuition + coa.fees + coa.housing;

  // Non-refundable institutional aid
  const totalNonRefundableAid = aid.institutionalNonRefundable.grants + aid.institutionalNonRefundable.scholarships;

  // Non-refundable aid can only pay direct billed charges, capped at the bill
  const nonRefundableApplied = Math.min(totalNonRefundableAid, directBilledCharges);
  const forfeitedNonRefundableAid = Math.max(0, totalNonRefundableAid - directBilledCharges);

  // Remaining bill after non-refundable aid
  const remainingBillAfterNonRefundable = directBilledCharges - nonRefundableApplied;

  // Refundable aid
  const totalRefundableAid = aid.refundableAid.federalPellOrGrants + aid.refundableAid.externalScholarships + aid.refundableAid.federalLoans;

  // Refundable aid pays remaining bill first
  const refundableAppliedToBill = Math.min(totalRefundableAid, remainingBillAfterNonRefundable);

  // Expected refund check = surplus refundable aid after bill is paid
  const expectedRefundCheck = Math.max(0, totalRefundableAid - remainingBillAfterNonRefundable);

  // Net out-of-pocket for billed charges (what student still owes the bursar)
  const netOutOfPocketBilled = Math.max(0, remainingBillAfterNonRefundable - totalRefundableAid);

  // True affordability gap including off-campus housing
  const netOutOfPocketTotalCoa = Math.max(0, totalCostOfAttendance - (nonRefundableApplied + totalRefundableAid));

  // Off-campus housing not billed by school
  const unallocatedOffCampusHousing = coa.housingBilledBySchool ? 0 : coa.housing;

  // Determine status
  let status: AidStatus;
  if (expectedRefundCheck > 0) status = "refund";
  else if (netOutOfPocketBilled > 0) status = "out-of-pocket";
  else status = "balanced";

  // Validation warnings
  const validationWarnings: ValidationWarning[] = [];

  if (forfeitedNonRefundableAid > 0) {
    validationWarnings.push({
      code: "FORFEITED_NON_REFUNDABLE_AID",
      message: `⚠️ ${formatCents(forfeitedNonRefundableAid)} of institutional grants/scholarships cannot be used — they exceed your direct school charges. This aid is forfeited (cannot become a cash refund).`,
      severity: "warning",
    });
  }

  if (coaInput.tuition < 0 || coaInput.fees < 0 || coaInput.housing < 0) {
    validationWarnings.push({
      code: "NEGATIVE_COA_INPUT",
      message: "One or more Cost of Attendance inputs were negative; they have been treated as $0.",
      severity: "info",
    });
  }

  if (aidInput.institutionalNonRefundable.grants < 0 || aidInput.institutionalNonRefundable.scholarships < 0 ||
      aidInput.refundableAid.federalPellOrGrants < 0 || aidInput.refundableAid.externalScholarships < 0 ||
      aidInput.refundableAid.federalLoans < 0) {
    validationWarnings.push({
      code: "NEGATIVE_AID_INPUT",
      message: "One or more Financial Aid inputs were negative; they have been treated as $0.",
      severity: "info",
    });
  }

  if (netOutOfPocketTotalCoa > 0 && expectedRefundCheck === 0) {
    validationWarnings.push({
      code: "AFFORDABILITY_GAP",
      message: `⚠️ Total Cost of Attendance exceeds all aid by ${formatCents(netOutOfPocketTotalCoa)}. Consider emergency aid resources, payment plans, or additional loans.`,
      severity: "warning",
    });
  }

  return {
    inputs: { coa, aid },
    directBilledCharges,
    totalCostOfAttendance,
    totalNonRefundableAid,
    nonRefundableApplied,
    forfeitedNonRefundableAid,
    remainingBillAfterNonRefundable,
    totalRefundableAid,
    refundableAppliedToBill,
    expectedRefundCheck,
    netOutOfPocketBilled,
    netOutOfPocketTotalCoa,
    unallocatedOffCampusHousing,
    status,
    validationWarnings,
    display: {
      directBilledCharges: formatCents(directBilledCharges),
      totalCostOfAttendance: formatCents(totalCostOfAttendance),
      totalNonRefundableAid: formatCents(totalNonRefundableAid),
      nonRefundableApplied: formatCents(nonRefundableApplied),
      forfeitedNonRefundableAid: formatCents(forfeitedNonRefundableAid),
      remainingBillAfterNonRefundable: formatCents(remainingBillAfterNonRefundable),
      totalRefundableAid: formatCents(totalRefundableAid),
      refundableAppliedToBill: formatCents(refundableAppliedToBill),
      expectedRefundCheck: formatCents(expectedRefundCheck),
      netOutOfPocketBilled: formatCents(netOutOfPocketBilled),
      netOutOfPocketTotalCoa: formatCents(netOutOfPocketTotalCoa),
      unallocatedOffCampusHousing: formatCents(unallocatedOffCampusHousing),
    },
  };
}

/* ──────────────────────────────────────────────
 *  Allocation Engine
 * ────────────────────────────────────────────── */

export function validateAllocation(
  allocation: RefundAllocation,
  expectedRefundCheck: number
): AllocationValidationResult {
  const totalAllocated = allocation.rent + allocation.textbooks + allocation.emergencySavings + allocation.investing;
  const remainingBalance = expectedRefundCheck - totalAllocated;
  const isOverAllocated = remainingBalance < 0;
  const isFullyAllocated = remainingBalance === 0 && expectedRefundCheck > 0;

  const percentages: Record<AllocationCategory, number> = {
    rent: safePercent(allocation.rent, expectedRefundCheck),
    textbooks: safePercent(allocation.textbooks, expectedRefundCheck),
    emergencySavings: safePercent(allocation.emergencySavings, expectedRefundCheck),
    investing: safePercent(allocation.investing, expectedRefundCheck),
  };

  return {
    allocations: allocation,
    expectedRefundCheck,
    totalAllocated,
    remainingBalance,
    isOverAllocated,
    isFullyAllocated,
    percentages,
  };
}

/** Create an empty allocation (all zeros). */
export function emptyAllocation(): RefundAllocation {
  return { rent: 0, textbooks: 0, emergencySavings: 0, investing: 0 };
}

/** Clamp a single category allocation so total doesn't exceed expectedRefundCheck (if capEnabled). */
export function clampAllocationForCategory(
  current: RefundAllocation,
  category: AllocationCategory,
  newValueCents: number,
  expectedRefundCheck: number,
  capEnabled: boolean
): RefundAllocation {
  const clampedValue = clampCentsMinZero(newValueCents);
  const otherTotal = Object.entries(current)
    .filter(([k]) => k !== category)
    .reduce((sum, [, v]) => sum + v, 0);

  let finalValue = clampedValue;
  if (capEnabled && otherTotal + clampedValue > expectedRefundCheck) {
    finalValue = Math.max(0, expectedRefundCheck - otherTotal);
  }

  return { ...current, [category]: finalValue };
}

/** Distribute the expected refund check across categories using preset weights. */
export function applyPresetAllocation(
  expectedRefundCheck: number,
  preset: "even" | "rentHeavy" | "savingsFirst" | "autoRent" = "even",
  offCampusHousingCents: number = 0
): RefundAllocation {
  if (expectedRefundCheck <= 0) return emptyAllocation();

  let weights: Record<AllocationCategory, number>;

  switch (preset) {
    case "even":
      weights = { rent: 1, textbooks: 1, emergencySavings: 1, investing: 1 };
      break;
    case "rentHeavy":
      weights = { rent: 5, textbooks: 1, emergencySavings: 2, investing: 1 };
      break;
    case "savingsFirst":
      weights = { rent: 2, textbooks: 1, emergencySavings: 4, investing: 2 };
      break;
    case "autoRent":
      // Put off-campus housing amount into rent first, then split remainder evenly
      const rentPortion = Math.min(offCampusHousingCents, expectedRefundCheck);
      const remainder = expectedRefundCheck - rentPortion;
      const evenSplit = distributeProportionally(remainder, [1, 1, 1]);
      return {
        rent: rentPortion + (evenSplit[0] ?? 0),
        textbooks: evenSplit[1] ?? 0,
        emergencySavings: evenSplit[2] ?? 0,
        investing: 0, // investing gets nothing in auto-rent preset
      };
  }

  const distributed = distributeProportionally(expectedRefundCheck, [
    weights.rent,
    weights.textbooks,
    weights.emergencySavings,
    weights.investing,
  ]);

  return {
    rent: distributed[0] ?? 0,
    textbooks: distributed[1] ?? 0,
    emergencySavings: distributed[2] ?? 0,
    investing: distributed[3] ?? 0,
  };
}