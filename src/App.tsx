/**
 * AidClear — Student Affordability & Financial Aid Refund Platform
 * Main App Component with Navigation Shell
 */

import { useState, useMemo } from "react";
import { TabBar, TabPanel } from "./components/ui/TabBar";
import { CostOfAttendanceCard } from "./components/CostOfAttendanceCard";
import { FinancialAidCard } from "./components/FinancialAidCard";
import { SummaryBanner } from "./components/SummaryBanner";
import { RefundAllocationPlanner } from "./components/RefundAllocationPlanner";
import { HousingComparison } from "./components/HousingComparison";
import { CourseExpensePanel } from "./components/CourseExpensePanel";
import { LaunchPrepPanel } from "./components/LaunchPrepPanel";
import { ResourcesPanel } from "./components/ResourcesPanel";
import { calculateAidSummary, type CostOfAttendanceInput, type FinancialAidInput, type AidSummaryResult } from "./lib/refundCalculator";
import { SCENARIO_PRESETS } from "./lib/presets";
import { dollarsToCents } from "./lib/format";

/* ──────────────────────────────────────────────
 *  Tab Definitions
 * ────────────────────────────────────────────── */

const TABS = [
  { id: "aid-refund", label: "Aid & Refund", icon: "💰" },
  { id: "housing-compare", label: "Housing Compare", icon: "🏠" },
  { id: "course-expenses", label: "Course Expenses", icon: "📚" },
  { id: "launch-prep", label: "Launch Prep", icon: "🚀" },
  { id: "resources", label: "Resources", icon: "🆘" },
];

type TabId = (typeof TABS)[number]["id"];

/* ──────────────────────────────────────────────
 *  Default State
 * ────────────────────────────────────────────── */

const DEFAULT_COA: CostOfAttendanceInput = {
  tuition: 12000,
  fees: 1500,
  housing: 8000,
  housingBilledBySchool: false,
};

const DEFAULT_AID: FinancialAidInput = {
  institutionalNonRefundable: { grants: 3000, scholarships: 2000 },
  refundableAid: { federalPellOrGrants: 6500, externalScholarships: 1000, federalLoans: 5500 },
};

/* ──────────────────────────────────────────────
 *  Main App
 * ────────────────────────────────────────────── */

export function App() {
  // Core financial state
  const [coa, setCoa] = useState<CostOfAttendanceInput>(DEFAULT_COA);
  const [aid, setAid] = useState<FinancialAidInput>(DEFAULT_AID);
  const [courses, setCourses] = useState<Array<{ id: string; courseCode: string; title: string; books: number; labFees: number; software: number; verified: boolean }>>([]);
  const [activeTab, setActiveTab] = useState<TabId>("aid-refund");

  // Derived calculations
  const aidSummary = useMemo(() => calculateAidSummary(coa, aid), [coa, aid]);

  // Preset handlers
  const applyPreset = (preset: typeof SCENARIO_PRESETS[0]) => {
    setCoa(preset.coa);
    setAid(preset.aid);
    if (preset.courses) {
      setCourses(
        preset.courses.map((c, i) => ({
          id: `preset-${i}`,
          courseCode: c.courseCode,
          title: c.title,
          books: dollarsToCents(c.books),
          labFees: dollarsToCents(c.labFees),
          software: dollarsToCents(c.software),
          verified: false,
        }))
      );
    }
    setActiveTab("aid-refund");
  };

  const handleReset = () => {
    setCoa(DEFAULT_COA);
    setAid(DEFAULT_AID);
    setCourses([]);
    setActiveTab("aid-refund");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">🎓</span>
              <div>
                <h1 className="text-xl font-bold text-slate-900">AidClear</h1>
                <p className="text-xs text-slate-500">Student Affordability & Financial Aid Refund Platform</p>
              </div>
            </div>

            {/* Preset Buttons */}
            <div className="flex items-center gap-2">
              {SCENARIO_PRESETS.slice(0, 3).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  title={preset.description}
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-300 rounded-lg hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                title="Reset to defaults"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Tab Bar */}
          <nav className="pb-4" aria-label="Main navigation">
            <TabBar
              tabs={TABS}
              activeTab={activeTab}
              onChange={setActiveTab}
              variant="line"
              fullWidth
            />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Tab Panels */}
          <TabPanel id="aid-refund" activeTab={activeTab} tabListId="main-tabs">
            <AidRefundTab
              coa={coa}
              aid={aid}
              aidSummary={aidSummary}
              onCoaChange={setCoa}
              onAidChange={setAid}
            />
          </TabPanel>

          <TabPanel id="housing-compare" activeTab={activeTab} tabListId="main-tabs">
            <HousingComparison
              baseCoa={coa}
              aid={aid}
            />
          </TabPanel>

          <TabPanel id="course-expenses" activeTab={activeTab} tabListId="main-tabs">
            <CourseExpensePanel
              courses={courses}
              onCoursesChange={setCourses}
              coaTextbookBudget={coa.tuition > 0 ? dollarsToCents(500) : undefined} // placeholder budget
              showImportButton={true}
              onImportClick={() => setActiveTab("aid-refund")}
            />
          </TabPanel>

          <TabPanel id="launch-prep" activeTab={activeTab} tabListId="main-tabs">
            <LaunchPrepPanel />
          </TabPanel>

          <TabPanel id="resources" activeTab={activeTab} tabListId="main-tabs">
            <ResourcesPanel
              aidStatus={aidSummary.status}
              netOutOfPocketTotalCoa={aidSummary.netOutOfPocketTotalCoa}
            />
          </TabPanel>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-slate-500">
            AidClear v0.1 — Built for students. Not financial advice. Always verify with your school's financial aid office.
          </p>
        </div>
      </footer>
    </div>
  );
}

/* ──────────────────────────────────────────────
 *  Aid & Refund Tab (Core Dashboard)
 * ────────────────────────────────────────────── */

function AidRefundTab({
  coa,
  aid,
  aidSummary,
  onCoaChange,
  onAidChange,
}: {
  coa: CostOfAttendanceInput;
  aid: FinancialAidInput;
  aidSummary: AidSummaryResult;
  onCoaChange: (coa: CostOfAttendanceInput) => void;
  onAidChange: (aid: FinancialAidInput) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Inputs */}
      <div className="lg:col-span-7 space-y-6">
        <CostOfAttendanceCard
          value={coa}
          onChange={onCoaChange}
          directBilledCharges={aidSummary.directBilledCharges}
          totalCoa={aidSummary.totalCostOfAttendance}
        />
        <FinancialAidCard
          value={aid}
          onChange={onAidChange}
          totalNonRefundable={aidSummary.totalNonRefundableAid}
          totalRefundable={aidSummary.totalRefundableAid}
          forfeitedNonRefundable={aidSummary.forfeitedNonRefundableAid}
        />
      </div>

      {/* Right Column: Summary + Allocation */}
      <div className="lg:col-span-5 space-y-6">
        <SummaryBanner result={aidSummary} />
        <RefundAllocationPlanner
          expectedRefundCheck={aidSummary.expectedRefundCheck}
          offCampusHousingCents={aidSummary.unallocatedOffCampusHousing}
        />
      </div>
    </div>
  );
}