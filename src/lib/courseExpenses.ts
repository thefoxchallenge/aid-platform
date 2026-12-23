/**
 * Course Expense Estimator & Smart Import Types
 * Feeds textbook/lab/tech costs into COA and Allocation Planner.
 * All monetary values in integer cents.
 */

import { dollarsToCents, centsToDollars, clampCentsMinZero } from "./format";

/* ──────────────────────────────────────────────
 *  Core Types
 * ────────────────────────────────────────────── */

export interface CourseExpense {
  id: string; // UUID or "course-{index}"
  courseCode: string; // e.g., "CS 101"
  title: string; // e.g., "Introduction to Computer Science"
  /** Estimated textbook & required materials cost. */
  books: number; // cents
  /** Lab fees, studio fees, course-specific fees billed by school. */
  labFees: number; // cents
  /** Required software licenses, hardware, clickers, etc. */
  software: number; // cents
  /** User has manually verified this line item. */
  verified: boolean;
  /** Optional: term/semester this course belongs to. */
  term?: string;
}

/** Aggregated totals from all courses. */
export interface CourseExpenseTotals {
  totalBooks: number; // cents
  totalLabFees: number; // cents
  totalSoftware: number; // cents
  grandTotal: number; // cents
  courseCount: number;
  verifiedCount: number;
}

/* ──────────────────────────────────────────────
 *  Smart Import Payload Types (for future Worker integration)
 * ────────────────────────────────────────────── */

export interface ParsedCourse {
  courseCode: string;
  title: string;
  /** Extracted/estimated costs — the UI will let user verify/edit. */
  estimatedBooks: number; // cents
  estimatedLabFees: number; // cents
  estimatedSoftware: number; // cents;
  /** Confidence score 0-1 from OCR/LLM. */
  confidence: number;
  /** Raw text snippet for review. */
  sourceSnippet: string;
}

export interface ParsedAidAward {
  /** Award name as it appears on the letter. */
  name: string;
  /** Categorized by our engine. */
  type: "institutional-grant" | "institutional-scholarship" | "federal-grant" | "external-scholarship" | "federal-loan" | "unknown";
  amount: number; // cents
  /** Is this award renewable? */
  renewable?: boolean;
  /** Term/semester applicability. */
  term?: string;
  confidence: number;
  sourceSnippet: string;
}

export interface ScheduleImportResult {
  courses: ParsedCourse[];
  /** Any unstructured text that couldn't be parsed into courses. */
  rawText: string;
  /** File metadata. */
  fileName: string;
  fileType: "pdf" | "image" | "text";
  importedAt: number; // timestamp
}

export interface AidLetterImportResult {
  awards: ParsedAidAward[];
  rawText: string;
  fileName: string;
  fileType: "pdf" | "image" | "text";
  importedAt: number;
}

/* ──────────────────────────────────────────────
 *  Calculation Helpers
 * ────────────────────────────────────────────── */

function toCents(val: number): number {
  return clampCentsMinZero(dollarsToCents(val));
}

/** Sum all course expenses into aggregated totals. */
export function sumCourseExpenses(courses: CourseExpense[]): CourseExpenseTotals {
  const totals = courses.reduce(
    (acc, c) => {
      acc.totalBooks += c.books;
      acc.totalLabFees += c.labFees;
      acc.totalSoftware += c.software;
      acc.grandTotal += c.books + c.labFees + c.software;
      if (c.verified) acc.verifiedCount += 1;
      return acc;
    },
    { totalBooks: 0, totalLabFees: 0, totalSoftware: 0, grandTotal: 0, courseCount: courses.length, verifiedCount: 0 }
  );
  return totals;
}

/** Create a new empty course expense row. */
export function createEmptyCourse(id: string): CourseExpense {
  return {
    id,
    courseCode: "",
    title: "",
    books: 0,
    labFees: 0,
    software: 0,
    verified: false,
  };
}

/** Update a single course field and return new array (immutable). */
export function updateCourseField(
  courses: CourseExpense[],
  id: string,
  field: keyof Omit<CourseExpense, "id" | "verified">,
  value: string | number
): CourseExpense[] {
  return courses.map((c) => {
    if (c.id !== id) return c;
    const numValue = typeof value === "string" ? Number(value) : value;
    return {
      ...c,
      [field]: field === "books" || field === "labFees" || field === "software"
        ? toCents(numValue)
        : value,
    } as CourseExpense;
  });
}

/** Toggle verified status. */
export function toggleCourseVerified(courses: CourseExpense[], id: string): CourseExpense[] {
  return courses.map((c) => (c.id === id ? { ...c, verified: !c.verified } : c));
}

/** Remove a course. */
export function removeCourse(courses: CourseExpense[], id: string): CourseExpense[] {
  return courses.filter((c) => c.id !== id);
}

/** Convert parsed import draft → editable CourseExpense[] (user verifies). */
export function parsedCoursesToEditable(parsed: ParsedCourse[]): CourseExpense[] {
  return parsed.map((p, i) => ({
    id: `import-${Date.now()}-${i}`,
    courseCode: p.courseCode,
    title: p.title,
    books: p.estimatedBooks,
    labFees: p.estimatedLabFees,
    software: p.estimatedSoftware,
    verified: false, // user must verify
  }));
}

/** Convert parsed aid awards → FinancialAidInput partial (user verifies). */
export function parsedAidToInput(parsed: ParsedAidAward[]): Partial<{
  institutionalNonRefundable: { grants: number; scholarships: number };
  refundableAid: { federalPellOrGrants: number; externalScholarships: number; federalLoans: number };
}> {
  const result = {
    institutionalNonRefundable: { grants: 0, scholarships: 0 },
    refundableAid: { federalPellOrGrants: 0, externalScholarships: 0, federalLoans: 0 },
  };

  for (const award of parsed) {
    switch (award.type) {
      case "institutional-grant":
        result.institutionalNonRefundable.grants += award.amount;
        break;
      case "institutional-scholarship":
        result.institutionalNonRefundable.scholarships += award.amount;
        break;
      case "federal-grant":
        result.refundableAid.federalPellOrGrants += award.amount;
        break;
      case "external-scholarship":
        result.refundableAid.externalScholarships += award.amount;
        break;
      case "federal-loan":
        result.refundableAid.federalLoans += award.amount;
        break;
      default:
        // unknown — let user decide where to put it
        break;
    }
  }
  return result;
}

/* ──────────────────────────────────────────────
 *  Display Helpers
 * ────────────────────────────────────────────── */

export function formatCourseTotals(totals: CourseExpenseTotals): Record<keyof CourseExpenseTotals, string> {
  return {
    totalBooks: `$${centsToDollars(totals.totalBooks).toLocaleString()}`,
    totalLabFees: `$${centsToDollars(totals.totalLabFees).toLocaleString()}`,
    totalSoftware: `$${centsToDollars(totals.totalSoftware).toLocaleString()}`,
    grandTotal: `$${centsToDollars(totals.grandTotal).toLocaleString()}`,
    courseCount: totals.courseCount.toString(),
    verifiedCount: totals.verifiedCount.toString(),
  };
}