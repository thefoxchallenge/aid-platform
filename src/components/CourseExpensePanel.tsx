/**
 * CourseExpensePanel — Per-course expense estimator feeding into COA & allocation.
 */

import { useState, useMemo } from "react";
import { Card, CardSection, CardFooter } from "./ui/Card";
import { MoneyInput } from "./ui/MoneyInput";
import { Badge } from "./ui/Badge";
import { formatCents, parseDollarInput } from "../lib/format";
import {
  type CourseExpense,
  sumCourseExpenses,
  createEmptyCourse,
} from "../lib/courseExpenses";

interface CourseExpensePanelProps {
  /** Current courses (controlled). */
  courses: CourseExpense[] | undefined;
  /** Called when courses change. */
  onCoursesChange: ((courses: CourseExpense[]) => void) | undefined;
  /** Total textbook budget from COA (for reference). */
  coaTextbookBudget: number | undefined; // cents
  /** Show import button (stub). */
  showImportButton: boolean | undefined;
  /** Import button click handler. */
  onImportClick: (() => void) | undefined;
}

const ICON_VERIFIED = "✅";
const ICON_UNVERIFIED = "⭕";

export function CourseExpensePanel({
  courses: controlledCourses,
  onCoursesChange,
  coaTextbookBudget,
  showImportButton = true,
  onImportClick,
}: CourseExpensePanelProps) {
  const isControlled = controlledCourses !== undefined;
  const [internalCourses, setInternalCourses] = useState<CourseExpense[]>(() =>
    controlledCourses ?? [createEmptyCourse("course-1")]
  );

  const currentCourses = isControlled ? controlledCourses : internalCourses;

  const totals = useMemo(() => sumCourseExpenses(currentCourses), [currentCourses]);

  const updateCourse = (id: string, field: keyof Omit<CourseExpense, "id" | "verified">, value: string | number) => {
    const next = currentCourses.map((c) =>
      c.id === id ? { ...c, [field]: typeof value === "string" ? parseDollarInput(value) : value } : c
    );
    if (isControlled) onCoursesChange?.(next); else setInternalCourses(next);
  };

  const handleToggleVerified = (id: string) => {
    const next = currentCourses.map((c) => (c.id === id ? { ...c, verified: !c.verified } : c));
    if (isControlled) onCoursesChange?.(next); else setInternalCourses(next);
  };

  const handleRemove = (id: string) => {
    if (currentCourses.length <= 1) return; // Keep at least one row
    const next = currentCourses.filter((c) => c.id !== id);
    if (isControlled) onCoursesChange?.(next); else setInternalCourses(next);
  };

  const handleAddCourse = () => {
    const next = [...currentCourses, createEmptyCourse(`course-${Date.now()}`)];
    if (isControlled) onCoursesChange?.(next); else setInternalCourses(next);
  };

  const handleImportClick = () => {
    onImportClick?.();
    // In real app: open file picker modal
  };

  return (
    <Card title="Course Expense Estimator" subtitle="Add each course to estimate textbooks, lab fees, and software costs">
      {/* Import Button */}
      {showImportButton && (
        <CardFooter divided={false} className="mb-4">
          <button
            type="button"
            onClick={handleImportClick}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <span className="text-base">📄</span>
            <span>Import Schedule / Aid Letter (PDF/Image)</span>
            <Badge variant="outline" size="sm">Coming Soon</Badge>
          </button>
        </CardFooter>
      )}

      {/* Course Rows */}
      <CardSection title={`Courses (${totals.courseCount})`}>
        <div className="space-y-4">
          {currentCourses.map((course, index) => (
            <CourseRow
              key={course.id}
              course={course}
              index={index}
              onUpdate={updateCourse}
              onToggleVerified={handleToggleVerified}
              onRemove={handleRemove}
              canRemove={currentCourses.length > 1}
            />
          ))}
        </div>
      </CardSection>

      {/* Add Course Button */}
      <CardFooter divided={false} className="pb-0">
        <button
          type="button"
          onClick={handleAddCourse}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <span className="text-lg">➕</span>
          Add Another Course
        </button>
      </CardFooter>

      {/* Totals Summary */}
      <CardSection title="Estimated Totals">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TotalCard label="Textbooks & Supplies" value={formatCents(totals.totalBooks)} detail={`${totals.verifiedCount}/${totals.courseCount} verified`} icon="📚" />
          <TotalCard label="Lab Fees" value={formatCents(totals.totalLabFees)} icon="🧪" />
          <TotalCard label="Software & Tech" value={formatCents(totals.totalSoftware)} icon="💻" />
          <TotalCard label="Grand Total" value={formatCents(totals.grandTotal)} highlight icon="💰" />
        </div>

        {/* Textbook budget comparison */}
        {coaTextbookBudget !== undefined && totals.totalBooks > 0 && (
          <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">Textbook Budget vs. COA Allowance</p>
                <p className="text-sm text-slate-500">Your estimated textbook costs vs. what's in your Cost of Attendance</p>
              </div>
              <div className="text-right">
                <p className="font-mono tabular-nums text-lg font-semibold text-indigo-700">
                  {formatCents(totals.totalBooks)} / {formatCents(coaTextbookBudget)}
                </p>
                <p className="text-sm text-slate-500">
                  {totals.totalBooks > coaTextbookBudget
                    ? `Over by ${formatCents(totals.totalBooks - coaTextbookBudget)}`
                    : `Under by ${formatCents(coaTextbookBudget - totals.totalBooks)}`}
                </p>
              </div>
            </div>
            <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (totals.totalBooks / (coaTextbookBudget || 1)) * 100)}%`,
                  backgroundColor: totals.totalBooks > coaTextbookBudget ? "#ef4444" : "#3b82f6",
                }}
              />
            </div>
          </div>
        )}
      </CardSection>
    </Card>
  );
}

function CourseRow({
  course,
  index,
  onUpdate,
  onToggleVerified,
  onRemove,
  canRemove,
}: {
  course: CourseExpense;
  index: number;
  onUpdate: (id: string, field: keyof Omit<CourseExpense, "id" | "verified">, value: string | number) => void;
  onToggleVerified: (id: string) => void;
  onRemove: (id: string) => void;
  canRemove: boolean;
}) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-500">Course {index + 1}</span>
        <button
          type="button"
          onClick={() => onToggleVerified(course.id)}
          className={`p-1 rounded transition-colors ${course.verified ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500 hover:bg-slate-300"}`}
          aria-label={course.verified ? "Mark as unverified" : "Mark as verified"}
          aria-pressed={course.verified}
        >
          <span className="text-base">{course.verified ? ICON_VERIFIED : ICON_UNVERIFIED}</span>
        </button>
        <span className="text-xs text-slate-500 ml-auto">{course.verified ? "Verified" : "Unverified"}</span>
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(course.id)}
            className="ml-2 p-1 text-slate-400 hover:text-rose-500 rounded transition-colors"
            aria-label="Remove course"
          >
            🗑️
          </button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <MoneyInput
          label="Course Code"
          valueCents={0}
          onChangeCents={() => {}}
          placeholder="CS 101"
          // Using a custom text input approach for course code/title
        />
        {/* We'll use regular inputs for text fields */}
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Course Code</label>
          <input
            type="text"
            value={course.courseCode}
            onChange={(e) => onUpdate(course.id, "courseCode", e.target.value)}
            placeholder="CS 101"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-500 mb-1">Course Title</label>
          <input
            type="text"
            value={course.title}
            onChange={(e) => onUpdate(course.id, "title", e.target.value)}
            placeholder="Introduction to Computer Science"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <MoneyInput
          label="Textbooks & Supplies"
          valueCents={course.books}
          onChangeCents={(c) => onUpdate(course.id, "books", c)}
          placeholder="150.00"
          helperText="Required books, materials"
        />
        <MoneyInput
          label="Lab / Course Fees"
          valueCents={course.labFees}
          onChangeCents={(c) => onUpdate(course.id, "labFees", c)}
          placeholder="50.00"
          helperText="Billed by school (goes to direct charges)"
        />
        <MoneyInput
          label="Software / Hardware"
          valueCents={course.software}
          onChangeCents={(c) => onUpdate(course.id, "software", c)}
          placeholder="0.00"
          helperText="Licenses, clickers, specialized hardware"
        />
      </div>
    </div>
  );
}

function TotalCard({
  label,
  value,
  detail,
  icon,
  highlight = false,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: string;
  highlight?: boolean;
}) {
  return (
    <div className={`p-4 rounded-lg border ${highlight ? "bg-indigo-50 border-indigo-200" : "bg-white border-slate-200"}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg" aria-hidden="true">{icon}</span>
        <p className="text-sm font-medium text-slate-700">{label}</p>
      </div>
      <p className={`font-mono tabular-nums text-2xl font-bold ${highlight ? "text-indigo-700" : "text-slate-900"}`}>{value}</p>
      {detail && <p className="text-xs text-slate-500 mt-1">{detail}</p>}
    </div>
  );
}