/**
 * LaunchPrepPanel — Pre-college preparation: packing lists, dorm restrictions, tech requirements.
 */

import { useState, useMemo } from "react";
import { Card, CardSection } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { formatCents, dollarsToCents } from "../lib/format";
import { SAMPLE_UNIVERSITIES, type UniversityProfile } from "../lib/presets";

interface LaunchPrepPanelProps {
  /** Selected university (controlled). */
  selectedUniversityId?: string;
  /** Called when university selection changes. */
  onUniversityChange?: (id: string) => void;
  /** Persisted checklist state (localStorage key). */
  storageKey?: string;
}

const STORAGE_PREFIX = "aid-platform-launch-prep-";

export function LaunchPrepPanel({
  selectedUniversityId: controlledUniversityId,
  onUniversityChange,
  storageKey = "default",
}: LaunchPrepPanelProps) {
  const isControlled = controlledUniversityId !== undefined;
  const controlledId: string = controlledUniversityId ?? SAMPLE_UNIVERSITIES[0]!.id;
  const [internalUniversityId, setInternalUniversityId] = useState<string>(controlledId);

  const universityId = controlledUniversityId ?? internalUniversityId;
  const university = (SAMPLE_UNIVERSITIES.find((u) => u.id === universityId) ?? SAMPLE_UNIVERSITIES[0]) as UniversityProfile;

  // Checklist persistence
  const checklistKey = `${STORAGE_PREFIX}${storageKey}-${universityId}`;
  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const stored = localStorage.getItem(checklistKey);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggleItem = (itemId: string) => {
    const next = new Set(checkedItems);
    if (next.has(itemId)) next.delete(itemId); else next.add(itemId);
    setCheckedItems(next);
    try {
      localStorage.setItem(checklistKey, JSON.stringify([...next]));
    } catch {
      // ignore quota errors
    }
  };

  const handleUniversityChange = (id: string) => {
    if (isControlled) onUniversityChange?.(id); else setInternalUniversityId(id);
  };

  // Progress calculation
  const totalItems = useMemo(
    () => university.packingList.reduce((sum: number, cat: { items: unknown[] }) => sum + cat.items.length, 0) +
      university.dormRestrictions.length +
      university.techRequirements.length,
    [university]
  );
  const completedItems = useMemo(
    () => [...checkedItems].filter((id) => id.startsWith(`${universityId}-`)).length,
    [checkedItems, universityId]
  );
  const progressPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  return (
    <Card title="Launch Prep" subtitle={`Personalized preparation for ${university.name}`}>
      {/* University Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-700 mb-2">Select Your College</label>
        <select
          value={universityId}
          onChange={(e) => handleUniversityChange(e.target.value)}
          className="w-full sm:w-64 px-4 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {SAMPLE_UNIVERSITIES.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.type})
            </option>
          ))}
        </select>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-600">Preparation Progress</span>
          <span className="font-semibold text-indigo-700">{progressPercent}%</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-slate-500 mt-1">{completedItems} of {totalItems} items completed</p>
      </div>

      {/* Packing List */}
      <CardSection title="Packing List">
        {university.packingList.map((category: { category: string; items: Array<{ name: string; notes?: string; estimatedCost?: number }> }) => (
          <div key={category.category} className="mb-6">
            <h4 className="font-medium text-slate-900 mb-3 flex items-center gap-2">
              <span className="text-lg">{getCategoryIcon(category.category)}</span>
              {category.category}
            </h4>
            <div className="space-y-2">
              {category.items.map((item: { name: string; notes?: string; estimatedCost?: number }) => {
                const itemId = `${universityId}-packing-${category.category}-${item.name}`;
                const isChecked = checkedItems.has(itemId);
                return (
                  <label key={item.name} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(itemId)}
                      className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium text-slate-900 ${isChecked ? "line-through text-slate-400" : ""}`}>
                        {item.name}
                      </p>
                      {(item.notes || item.estimatedCost) && (
                        <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          {item.notes && <span>{item.notes}</span>}
                          {item.estimatedCost && (
                            <span className="font-mono text-indigo-700">~${formatCents(dollarsToCents(item.estimatedCost))}</span>
                          )}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </CardSection>

      {/* Dorm Restrictions */}
      <CardSection title="Dorm Restrictions & Policies">
        <div className="space-y-2">
          {university.dormRestrictions.map((restriction: { rule: string; details: string; severity: "strict" | "moderate" | "lenient" }) => (
            <div
              key={restriction.rule}
              className={`p-3 rounded-lg border-l-4 flex items-start gap-3 ${
                restriction.severity === "strict" ? "bg-rose-50 border-rose-400" :
                restriction.severity === "moderate" ? "bg-amber-50 border-amber-400" :
                "bg-sky-50 border-sky-400"
              }`}
            >
              <Badge
                variant={
                  restriction.severity === "strict" ? "danger" :
                  restriction.severity === "moderate" ? "warning" : "info"
                }
                size="sm"
              >
                {restriction.severity.toUpperCase()}
              </Badge>
              <div className="flex-1">
                <p className="font-medium text-slate-900">{restriction.rule}</p>
                <p className="text-sm text-slate-600 mt-0.5">{restriction.details}</p>
              </div>
            </div>
          ))}
        </div>
      </CardSection>

      {/* Housing Requirements */}
      <CardSection title="Housing Requirements">
        <ul className="space-y-2">
          {university.housingRequirements.map((req: string, i: number) => (
            <li key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="flex-shrink-0 text-indigo-500 mt-0.5">•</span>
              <p className="text-sm text-slate-700">{req}</p>
            </li>
          ))}
        </ul>
      </CardSection>

      {/* Tech Requirements */}
      <CardSection title="Technology Requirements">
        <div className="space-y-2">
          {university.techRequirements.map((tech: { item: string; spec: string; required: boolean; recommendedModels?: string[]; estimatedCost?: number }) => (
            <div
              key={tech.item}
              className="p-3 rounded-lg border border-slate-200 bg-white flex items-start gap-3"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl" aria-hidden="true">
                💻
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-900">{tech.item}</p>
                  {tech.required && <Badge variant="outline" size="sm">Required</Badge>}
                  {!tech.required && <Badge variant="neutral" size="sm">Recommended</Badge>}
                </div>
                <p className="text-sm text-slate-600 mt-1">{tech.spec}</p>
                {tech.recommendedModels && tech.recommendedModels.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    Recommended: {tech.recommendedModels.join(", ")}
                  </p>
                )}
                {tech.estimatedCost && (
                  <p className="text-sm font-mono text-indigo-700 mt-1">Est. cost: {formatCents(dollarsToCents(tech.estimatedCost))}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardSection>

      {/* Travel & Shipping */}
      <CardSection title="Travel & Shipping Estimates">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="pb-2">From Region</th>
                <th className="pb-2">Method</th>
                <th className="pb-2 text-right">Est. Cost (One-Way)</th>
                <th className="pb-2">Est. Time</th>
                <th className="pb-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {university.travelEstimates.map((travel: { fromRegion: string; method: string; estimatedCost: number; estimatedTime: string; notes?: string }, i: number) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="py-2 font-medium text-slate-900">{travel.fromRegion}</td>
                  <td className="py-2 capitalize">{travel.method}</td>
                  <td className="py-2 text-right font-mono tabular-nums font-semibold text-indigo-700">
                    {formatCents(dollarsToCents(travel.estimatedCost))}
                  </td>
                  <td className="py-2 text-slate-600">{travel.estimatedTime}</td>
                  <td className="py-2 text-slate-500">{travel.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardSection>
    </Card>
  );
}

function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    "Bedding & Bath": "🛏️",
    "Room Essentials": "🏠",
    "Kitchen": "🍳",
    "Health & Safety": "🩹",
    "Commuter Essentials": "🎒",
    "Tech & Supplies": "💻",
  };
  return icons[category] || "📦";
}