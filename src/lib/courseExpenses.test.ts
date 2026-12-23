/**
 * Unit tests for course expense estimator.
 */

import { describe, it, expect } from "vitest";
import {
  sumCourseExpenses,
  createEmptyCourse,
  updateCourseField,
  toggleCourseVerified,
  removeCourse,
  parsedCoursesToEditable,
  parsedAidToInput,
  type CourseExpense,
  type ParsedCourse,
  type ParsedAidAward,
} from "./courseExpenses";
import { dollarsToCents } from "./format";

const sampleCourses: CourseExpense[] = [
  { id: "1", courseCode: "CS 101", title: "Intro to CS", books: dollarsToCents(150), labFees: dollarsToCents(50), software: dollarsToCents(0), verified: true },
  { id: "2", courseCode: "MATH 200", title: "Calculus II", books: dollarsToCents(120), labFees: 0, software: dollarsToCents(80), verified: false },
  { id: "3", courseCode: "CHEM 101", title: "General Chemistry", books: dollarsToCents(200), labFees: dollarsToCents(75), software: 0, verified: true },
];

describe("sumCourseExpenses — Aggregation", () => {
  it("Sums books, lab fees, software correctly", () => {
    const totals = sumCourseExpenses(sampleCourses);
    expect(totals.totalBooks).toBe(dollarsToCents(470)); // 150 + 120 + 200
    expect(totals.totalLabFees).toBe(dollarsToCents(125)); // 50 + 0 + 75
    expect(totals.totalSoftware).toBe(dollarsToCents(80)); // 0 + 80 + 0
    expect(totals.grandTotal).toBe(dollarsToCents(675)); // 470 + 125 + 80
    expect(totals.courseCount).toBe(3);
    expect(totals.verifiedCount).toBe(2);
  });

  it("Handles empty array", () => {
    const totals = sumCourseExpenses([]);
    expect(totals.totalBooks).toBe(0);
    expect(totals.totalLabFees).toBe(0);
    expect(totals.totalSoftware).toBe(0);
    expect(totals.grandTotal).toBe(0);
    expect(totals.courseCount).toBe(0);
    expect(totals.verifiedCount).toBe(0);
  });
});

describe("createEmptyCourse — Factory", () => {
  it("Creates course with given id and zero values", () => {
    const course = createEmptyCourse("test-123");
    expect(course.id).toBe("test-123");
    expect(course.courseCode).toBe("");
    expect(course.title).toBe("");
    expect(course.books).toBe(0);
    expect(course.labFees).toBe(0);
    expect(course.software).toBe(0);
    expect(course.verified).toBe(false);
  });
});

describe("updateCourseField — Immutable Update", () => {
  it("Updates numeric field (books) with string input", () => {
    const next = updateCourseField(sampleCourses, "1", "books", "200");
    const updated = next.find(c => c.id === "1");
    expect(updated!.books).toBe(dollarsToCents(200));
    // Original unchanged
    expect(sampleCourses[0]!.books).toBe(dollarsToCents(150));
  });

  it("Updates string field (courseCode)", () => {
    const next = updateCourseField(sampleCourses, "2", "courseCode", "MATH 201");
    const updated = next.find(c => c.id === "2");
    expect(updated!.courseCode).toBe("MATH 201");
  });

  it("Ignores non-matching id", () => {
    const next = updateCourseField(sampleCourses, "999", "books", "500");
    expect(next).toEqual(sampleCourses);
  });
});

describe("toggleCourseVerified", () => {
  it("Toggles verified flag", () => {
    const next = toggleCourseVerified(sampleCourses, "2");
    expect(next.find(c => c.id === "2")?.verified).toBe(true);
    expect(next.find(c => c.id === "1")?.verified).toBe(true); // unchanged
  });
});

describe("removeCourse", () => {
  it("Removes course by id", () => {
    const next = removeCourse(sampleCourses, "2");
    expect(next.length).toBe(2);
    expect(next.find(c => c.id === "2")).toBeUndefined();
  });
});

describe("parsedCoursesToEditable — Import Draft Conversion", () => {
  const parsed: ParsedCourse[] = [
    { courseCode: "PHYS 101", title: "Physics I", estimatedBooks: dollarsToCents(180), estimatedLabFees: dollarsToCents(60), estimatedSoftware: 0, confidence: 0.9, sourceSnippet: "PHYS 101 - Physics I - Books: $180, Lab: $60" },
    { courseCode: "ENG 101", title: "English Comp", estimatedBooks: dollarsToCents(90), estimatedLabFees: 0, estimatedSoftware: 0, confidence: 0.85, sourceSnippet: "ENG 101 - English Comp - Books: $90" },
  ];

  it("Converts parsed courses to editable with verified=false", () => {
    const editable = parsedCoursesToEditable(parsed);
    expect(editable.length).toBe(2);
    expect(editable[0]!.courseCode).toBe("PHYS 101");
    expect(editable[0]!.books).toBe(dollarsToCents(180));
    expect(editable[0]!.verified).toBe(false);
    expect(editable[1]!.courseCode).toBe("ENG 101");
    expect(editable[1]!.books).toBe(dollarsToCents(90));
    expect(editable[1]!.verified).toBe(false);
  });

  it("Generates unique IDs", () => {
    const editable = parsedCoursesToEditable(parsed);
    expect(editable[0]!.id).not.toBe(editable[1]!.id);
    expect(editable[0]!.id).toContain("import-");
  });
});

describe("parsedAidToInput — Aid Letter Classification", () => {
  const parsed: ParsedAidAward[] = [
    { name: "University Grant", type: "institutional-grant", amount: dollarsToCents(3000), confidence: 0.95, sourceSnippet: "" },
    { name: "Merit Scholarship", type: "institutional-scholarship", amount: dollarsToCents(2000), confidence: 0.9, sourceSnippet: "" },
    { name: "Federal Pell Grant", type: "federal-grant", amount: dollarsToCents(6500), confidence: 0.98, sourceSnippet: "" },
    { name: "Private Scholarship", type: "external-scholarship", amount: dollarsToCents(1000), confidence: 0.8, sourceSnippet: "" },
    { name: "Direct Subsidized Loan", type: "federal-loan", amount: dollarsToCents(3500), confidence: 0.99, sourceSnippet: "" },
    { name: "Unknown Award", type: "unknown", amount: dollarsToCents(500), confidence: 0.5, sourceSnippet: "" },
  ];

  it("Maps award types to correct aid buckets", () => {
    const result = parsedAidToInput(parsed);
    expect(result.institutionalNonRefundable!.grants).toBe(dollarsToCents(3000));
    expect(result.institutionalNonRefundable!.scholarships).toBe(dollarsToCents(2000));
    expect(result.refundableAid!.federalPellOrGrants).toBe(dollarsToCents(6500));
    expect(result.refundableAid!.externalScholarships).toBe(dollarsToCents(1000));
    expect(result.refundableAid!.federalLoans).toBe(dollarsToCents(3500));
    // unknown type is ignored
  });

  it("Handles empty array", () => {
    const result = parsedAidToInput([]);
    expect(result.institutionalNonRefundable?.grants).toBe(0);
    expect(result.institutionalNonRefundable?.scholarships).toBe(0);
    expect(result.refundableAid?.federalPellOrGrants).toBe(0);
    expect(result.refundableAid?.externalScholarships).toBe(0);
    expect(result.refundableAid?.federalLoans).toBe(0);
  });
});