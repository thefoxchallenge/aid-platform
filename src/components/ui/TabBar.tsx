/**
 * TabBar — Simple accessible tab navigation.
 */

import { type HTMLAttributes, useId } from "react";

interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: string | number;
}

interface TabBarProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
  /** "line" = bottom border indicator, "pill" = background pill. */
  variant?: "line" | "pill";
  /** Full width tabs. */
  fullWidth?: boolean;
}

export function TabBar({
  tabs,
  activeTab,
  onChange,
  className = "",
  variant = "line",
  fullWidth = false,
}: TabBarProps) {
  const tabListId = useId();

  return (
    <div
      role="tablist"
      id={tabListId}
      aria-label="Main navigation"
      className={`flex ${fullWidth ? "w-full" : ""} ${variant === "pill" ? "gap-1 p-1 bg-slate-100 rounded-xl" : "gap-1 border-b border-slate-200"} ${className}`}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          id={`${tabListId}-tab-${tab.id}`}
          aria-controls={`${tabListId}-panel-${tab.id}`}
          aria-selected={activeTab === tab.id}
          aria-disabled={tab.disabled}
          tabIndex={activeTab === tab.id ? 0 : -1}
          disabled={tab.disabled}
          onClick={() => !tab.disabled && onChange(tab.id)}
          className={`
            relative flex items-center justify-center gap-1.5
            text-sm font-medium transition-all duration-150
            focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2
            disabled:opacity-50 disabled:cursor-not-allowed
            ${fullWidth ? "flex-1" : ""}
            ${variant === "pill"
              ? activeTab === tab.id
                ? "bg-white text-indigo-700 shadow-sm rounded-lg px-4 py-2"
                : "text-slate-600 hover:text-slate-900 rounded-lg px-4 py-2"
              : activeTab === tab.id
              ? "text-indigo-700 border-b-2 border-indigo-700 pb-3 -mb-px"
              : "text-slate-500 hover:text-slate-700 pb-3 border-b-2 border-transparent"
            }
          `}
        >
          {tab.icon && <span className="flex-shrink-0" aria-hidden="true">{tab.icon}</span>}
          <span>{tab.label}</span>
          {tab.badge !== undefined && tab.badge !== "" && (
            <span className={`
              ml-1 px-1.5 py-0.5 text-xs font-semibold rounded-full
              ${variant === "pill"
                ? activeTab === tab.id
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
                : "bg-slate-100 text-slate-600"
              }
            `}>
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** TabPanel — content panel for a tab. */
interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  id: string;
  activeTab: string;
  tabListId: string;
}

export function TabPanel({ id, activeTab, tabListId, children, className = "", ...props }: TabPanelProps) {
  const isActive = activeTab === id;

  return (
    <div
      role="tabpanel"
      id={`${tabListId}-panel-${id}`}
      aria-labelledby={`${tabListId}-tab-${id}`}
      hidden={!isActive}
      className={`${isActive ? "" : "hidden"} ${className}`}
      tabIndex={isActive ? 0 : -1}
      {...props}
    >
      {isActive && children}
    </div>
  );
}