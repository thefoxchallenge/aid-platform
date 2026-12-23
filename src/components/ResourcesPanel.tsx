/**
 * ResourcesPanel — Emergency aid, tech grants, and financial assistance discovery.
 */

import { useMemo } from "react";
import { Card, CardSection } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { formatCents } from "../lib/format";
import type { ResourceEntry } from "../lib/presets";
import { RESOURCE_DIRECTORY } from "../lib/presets";

interface ResourcesPanelProps {
  /** Current aid status to show context-aware resources. */
  aidStatus?: "refund" | "balanced" | "out-of-pocket";
  /** Net out-of-pocket total COA (for context). */
  netOutOfPocketTotalCoa?: number; // cents
  /** University ID for school-specific resources. */
  universityId?: string;
}

const CATEGORY_CONFIG: Record<ResourceEntry["category"], { icon: string; label: string; color: string }> = {
  "emergency-aid": { icon: "🆘", label: "Emergency Aid", color: "rose" },
  "tech-grant": { icon: "💻", label: "Tech Grants", color: "indigo" },
  "textbook-assistance": { icon: "📚", label: "Textbook Help", color: "emerald" },
  "housing-support": { icon: "🏠", label: "Housing Support", color: "amber" },
  "food-security": { icon: "🍽️", label: "Food Security", color: "orange" },
  "general": { icon: "🔍", label: "General Resources", color: "slate" },
};

const CATEGORY_COLORS: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  rose: { bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-800", badge: "bg-rose-100 text-rose-700" },
  indigo: { bg: "bg-indigo-50", border: "border-indigo-200", text: "text-indigo-800", badge: "bg-indigo-100 text-indigo-700" },
  emerald: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-800", badge: "bg-emerald-100 text-emerald-700" },
  amber: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-800", badge: "bg-amber-100 text-amber-700" },
  orange: { bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-800", badge: "bg-orange-100 text-orange-700" },
  slate: { bg: "bg-slate-50", border: "border-slate-200", text: "text-slate-800", badge: "bg-slate-100 text-slate-700" },
};

export function ResourcesPanel({ aidStatus, netOutOfPocketTotalCoa, universityId }: ResourcesPanelProps) {
  const filteredResources = useMemo(() => {
    let resources = RESOURCE_DIRECTORY;

    // Filter by university if specified
    if (universityId) {
      resources = resources.filter(
        (r) => !r.universitySpecific || r.universitySpecific.includes(universityId)
      );
    }

    // Sort by priority: context-aware first
    if (aidStatus === "out-of-pocket" && netOutOfPocketTotalCoa && netOutOfPocketTotalCoa > 0) {
      // Prioritize emergency aid, housing, food
      const priorityOrder = ["emergency-aid", "housing-support", "food-security", "tech-grant", "textbook-assistance", "general"];
      resources = [...resources].sort((a, b) => {
        const aIndex = priorityOrder.indexOf(a.category);
        const bIndex = priorityOrder.indexOf(b.category);
        return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
      });
    }

    return resources;
  }, [aidStatus, netOutOfPocketTotalCoa, universityId]);

  const isContextAware = aidStatus === "out-of-pocket" && netOutOfPocketTotalCoa && netOutOfPocketTotalCoa > 0;

  return (
    <Card
      title="Financial Assistance & Emergency Resources"
      subtitle={isContextAware
        ? `You have a ${formatCents(netOutOfPocketTotalCoa!)} affordability gap — these resources can help`
        : "Browse grants, emergency funds, and support programs"}
      className={isContextAware ? "ring-2 ring-rose-300 bg-rose-50/30" : ""}
    >
      {/* Context Banner */}
      {isContextAware && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-lg" role="alert">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 text-2xl" aria-hidden="true">🆘</span>
            <div>
              <h3 className="font-semibold text-rose-900">Affordability Gap Detected</h3>
              <p className="text-sm text-rose-700 mt-1">
                Your total Cost of Attendance exceeds all financial aid by <strong>{formatCents(netOutOfPocketTotalCoa!)}</strong>.
                Consider these emergency resources immediately:
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Resources Grid */}
      <div className="space-y-4">
        {filteredResources.map((resource) => {
          const config = CATEGORY_CONFIG[resource.category] ?? { icon: "❓", label: "Other", color: "slate" };
          const colors = CATEGORY_COLORS[config.color as "rose" | "indigo" | "emerald" | "amber" | "orange" | "slate"]!;

          return (
            <CardSection key={resource.id} className={`p-4 ${colors.bg} border ${colors.border} rounded-xl`}>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl" aria-hidden="true">
                  {config.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-slate-900">{resource.name}</h4>
                    <Badge variant="outline" size="sm" className={colors.badge}>
                      {config.label}
                    </Badge>
                    {resource.amount && (
                      <Badge variant="outline" size="sm" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                        {resource.amount}
                      </Badge>
                    )}
                    {resource.deadline && (
                      <Badge variant="outline" size="sm" className="bg-amber-50 text-amber-700 border-amber-200">
                        Deadline: {resource.deadline}
                      </Badge>
                    )}
                    {resource.universitySpecific && resource.universitySpecific.length > 0 && (
                      <Badge variant="outline" size="sm" className="bg-sky-50 text-sky-700 border-sky-200">
                        {resource.universitySpecific.map((id) => id.toUpperCase()).join(", ")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mb-2">{resource.description}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>Eligibility: {resource.eligibility.slice(0, 3).join(", ")}{resource.eligibility.length > 3 ? "…" : ""}</span>
                    <a
                      href={resource.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                    >
                      Apply →
                    </a>
                  </div>
                </div>
              </div>
            </CardSection>
          );
        })}
      </div>

      {/* Quick Links Footer */}
      <CardSection title="Quick Links" className="pt-4">
        <div className="flex flex-wrap gap-3">
          <QuickLink href="https://studentaid.gov/fafsa" label="FAFSA Application" icon="📋" />
          <QuickLink href="https://www.fns.usda.gov/snap/apply" label="SNAP Benefits" icon="🍽️" />
          <QuickLink href="https://www2.ed.gov/programs/triostudsupp/index.html" label="TRIO Programs" icon="🎓" />
          <QuickLink href="https://www.fastweb.com" label="Scholarship Search" icon="🔍" />
          <QuickLink href="/campus/basic-needs" label="Campus Basic Needs Center" icon="🏫" />
        </div>
      </CardSection>
    </Card>
  );
}

function QuickLink({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </a>
  );
}